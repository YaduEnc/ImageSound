/**
 * FSK Encoder: image (as base64) → binary packet → sequence of bits.
 * Packet format: [preamble 0x55 x4] [length 3 bytes BE] [payload] [checksum 1 byte]
 * Each bit is then repeated for error correction and mapped to FSK frequencies.
 */

import {
  PREAMBLE_BYTES,
  LENGTH_BYTES,
  MAX_PAYLOAD_BYTES,
  MAX_FILE_SIZE_BYTES,
} from "./constants";
import { encodeBitsWithRepetition, checksum } from "./errorCorrection";

/** Convert base64 data URL (e.g. from canvas) to raw base64 string and then to bytes */
export function base64DataURLToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1]! : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Build the full packet: preamble + length (2 bytes BE) + payload + checksum.
 * Returns the bit array (0s and 1s) that will be sent as FSK.
 */
export function buildPacket(payload: Uint8Array): number[] {
  if (payload.length > MAX_PAYLOAD_BYTES) {
    throw new Error(`Payload too large (max ${MAX_PAYLOAD_BYTES} bytes)`);
  }

  const preamble = new Uint8Array(PREAMBLE_BYTES);
  for (let i = 0; i < PREAMBLE_BYTES; i++) {
    preamble[i] = 0x55;
  }

  const length = new Uint8Array(LENGTH_BYTES);
  if (LENGTH_BYTES >= 3) {
    length[0] = (payload.length >> 16) & 0xff;
    length[1] = (payload.length >> 8) & 0xff;
    length[2] = payload.length & 0xff;
  } else {
    length[0] = (payload.length >> 8) & 0xff;
    length[1] = payload.length & 0xff;
  }

  const cs = checksum(payload);

  const bits: number[] = [];
  const pushByte = (b: number) => {
    for (let bit = 7; bit >= 0; bit--) {
      bits.push((b >> bit) & 1);
    }
  };

  for (let i = 0; i < preamble.length; i++) pushByte(preamble[i]!);
  for (let i = 0; i < length.length; i++) pushByte(length[i]!);
  for (let i = 0; i < payload.length; i++) pushByte(payload[i]!);
  pushByte(cs);

  return encodeBitsWithRepetition(bits);
}

/**
 * Compress image (data URL) to fit within maxBytes by resizing and JPEG quality.
 * Returns a data URL (JPEG) suitable for encoding.
 */
export function compressImageToDataUrl(
  dataUrl: string,
  maxBytes: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const maxDim = 2048;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas not supported"));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      let quality = 0.92;
      const tryEncode = (): string => {
        const jpeg = canvas.toDataURL("image/jpeg", quality);
        const payloadLen = base64DataURLToBytes(jpeg).length;
        if (payloadLen <= maxBytes || quality <= 0.2) return jpeg;
        quality = Math.max(0.2, quality - 0.15);
        return tryEncode();
      };
      const result = tryEncode();
      if (base64DataURLToBytes(result).length > maxBytes) {
        reject(new Error("Could not compress image to fit payload limit"));
        return;
      }
      resolve(result);
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = dataUrl;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * High-level: image file (File) → compress if needed → base64 → packet bits.
 * Supports files up to MAX_FILE_SIZE_BYTES (5 MB). Large images are compressed to fit.
 */
export async function imageFileToPacketBits(
  file: File,
  maxBytes: number = MAX_PAYLOAD_BYTES
): Promise<{ bits: number[]; payloadLength: number }> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum size is 5 MB.`
    );
  }
  let dataUrl = await fileToDataUrl(file);
  let payload = base64DataURLToBytes(dataUrl);
  if (payload.length > maxBytes) {
    dataUrl = await compressImageToDataUrl(dataUrl, maxBytes);
    payload = base64DataURLToBytes(dataUrl);
  }
  const bits = buildPacket(payload);
  return { bits, payloadLength: payload.length };
}
