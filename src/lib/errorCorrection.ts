/**
 * Basic error correction: repeat each bit N times (BIT_REPETITION),
 * decode by majority vote. Improves robustness to brief noise.
 */

import { BIT_REPETITION } from "./constants";

/**
 * Encode a bit array by repeating each bit BIT_REPETITION times.
 */
export function encodeBitsWithRepetition(bits: number[]): number[] {
  const out: number[] = [];
  for (const b of bits) {
    for (let i = 0; i < BIT_REPETITION; i++) {
      out.push(b);
    }
  }
  return out;
}

/**
 * Decode repeated bits by majority vote per block of BIT_REPETITION bits.
 * If tie, returns 0.
 */
export function decodeBitsWithMajority(repeatedBits: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < repeatedBits.length; i += BIT_REPETITION) {
    let sum = 0;
    for (let j = 0; j < BIT_REPETITION && i + j < repeatedBits.length; j++) {
      sum += repeatedBits[i + j];
    }
    out.push(sum > BIT_REPETITION / 2 ? 1 : 0);
  }
  return out;
}

/**
 * Compute simple XOR checksum over a byte array (one byte).
 */
export function checksum(bytes: Uint8Array): number {
  let c = 0;
  for (let i = 0; i < bytes.length; i++) {
    c ^= bytes[i];
  }
  return c & 0xff;
}
