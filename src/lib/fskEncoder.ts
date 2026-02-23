/**
 * FSK Encoder: image (as base64) → binary packet → sequence of bits.
 * Packet format: [preamble 0x55 x4] [length 2 bytes BE] [payload] [checksum 1 byte]
 * Each bit is then repeated for error correction and mapped to FSK frequencies.
 */

import {
  PREAMBLE_BYTES,
  LENGTH_BYTES,
  MAX_PAYLOAD_BYTES,
  BIT_REPETITION,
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
  length[0] = (payload.length >> 8) & 0xff;
  length[1] = payload.length & 0xff;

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
 * High-level: image file (File) → resize/compress optional → base64 → packet bits.
 * We don't resize here; we just convert to base64 and cap size to avoid huge transfers.
 */
export async function imageFileToPacketBits(
  file: File,
  maxBytes: number = MAX_PAYLOAD_BYTES
): Promise<{ bits: number[]; payloadLength: number }> {
  const dataUrl = await fileToDataUrl(file);
  const payload = base64DataURLToBytes(dataUrl);
  if (payload.length > maxBytes) {
    throw new Error(
      `Image too large (${(payload.length / 1024).toFixed(1)} KB). Max ${maxBytes / 1024} KB. Use a smaller image.`
    );
  }
  const bits = buildPacket(payload);
  return { bits, payloadLength: payload.length };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
