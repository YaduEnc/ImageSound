/**
 * FSK Decoder: raw bits (from FFT detection) → packet → payload bytes.
 * Expects repeated bits; decodes with majority, then parses preamble, length, payload, checksum.
 */

import {
  PREAMBLE_BYTES,
  LENGTH_BYTES,
  BIT_REPETITION,
  MAX_PAYLOAD_BYTES,
} from "./constants";
import { decodeBitsWithMajority, checksum } from "./errorCorrection";

/**
 * Find preamble (0x55 x PREAMBLE_BYTES) in bit stream; return start index or -1.
 */
function findPreamble(bits: number[]): number {
  const pattern: number[] = [];
  for (let i = 0; i < PREAMBLE_BYTES; i++) {
    for (let b = 7; b >= 0; b--) {
      pattern.push((0x55 >> b) & 1);
    }
  }
  for (let i = 0; i <= bits.length - pattern.length; i++) {
    let match = true;
    for (let j = 0; j < pattern.length; j++) {
      if (bits[i + j] !== pattern[j]) {
        match = false;
        break;
      }
    }
    if (match) return i;
  }
  return -1;
}

/**
 * Decode repeated bits to byte array. Assumes bits are aligned to byte boundaries
 * (preamble found so we're at start of packet). Returns null if invalid.
 */
function bitsToBytes(bits: number[]): Uint8Array | null {
  if (bits.length % 8 !== 0) return null;
  const bytes = new Uint8Array(bits.length / 8);
  for (let i = 0; i < bytes.length; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | (bits[i * 8 + j] ?? 0);
    }
    bytes[i] = b;
  }
  return bytes;
}

export type DecodeResult =
  | { ok: true; payload: Uint8Array }
  | { ok: false; error: string };

/**
 * Decode repeated FSK bits to payload. Finds preamble, reads length, extracts
 * payload, verifies checksum. Returns DecodeResult.
 */
export function decodePacket(repeatedBits: number[]): DecodeResult {
  const bits = decodeBitsWithMajority(repeatedBits);
  const start = findPreamble(bits);
  if (start < 0) {
    return { ok: false, error: "Sync not found" };
  }

  const afterPreamble = bits.slice(start);
  const lengthBits = afterPreamble.slice(0, (PREAMBLE_BYTES + LENGTH_BYTES) * 8);
  const lengthBytes = bitsToBytes(lengthBits);
  if (!lengthBytes || lengthBytes.length < PREAMBLE_BYTES + LENGTH_BYTES) {
    return { ok: false, error: "Invalid header" };
  }

  let payloadLength = 0;
  for (let i = 0; i < LENGTH_BYTES; i++) {
    payloadLength = (payloadLength << 8) | (lengthBytes[PREAMBLE_BYTES + i] ?? 0);
  }
  if (payloadLength <= 0 || payloadLength > MAX_PAYLOAD_BYTES) {
    return { ok: false, error: "Invalid payload length" };
  }

  const headerBytes = PREAMBLE_BYTES + LENGTH_BYTES;
  const totalPacketBitsDecoded = (headerBytes + payloadLength + 1) * 8;
  const packetBits = afterPreamble.slice(0, totalPacketBitsDecoded);
  const allBytes = bitsToBytes(packetBits);
  if (!allBytes || allBytes.length < headerBytes + payloadLength + 1) {
    return { ok: false, error: "Truncated packet" };
  }

  const payload = allBytes.slice(headerBytes, headerBytes + payloadLength);
  const expectedChecksum = allBytes[headerBytes + payloadLength]!;
  const actualChecksum = checksum(payload);
  if (expectedChecksum !== actualChecksum) {
    return { ok: false, error: "Checksum mismatch" };
  }

  return { ok: true, payload };
}

/**
 * Convert payload bytes (base64 image data) to data URL for <img> display.
 * Detects JPEG vs PNG from base64 prefix.
 */
export function payloadToDataUrl(payload: Uint8Array): string {
  let base64 = "";
  for (let i = 0; i < payload.length; i++) {
    base64 += String.fromCharCode(payload[i]!);
  }
  const mime = base64.startsWith("/9j/") ? "image/jpeg" : "image/png";
  return `data:${mime};base64,${base64}`;
}
