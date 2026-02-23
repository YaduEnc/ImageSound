/**
 * FSK (Frequency-Shift Keying) protocol constants.
 * Two distinct frequencies represent binary 0 and 1.
 */

export const SAMPLE_RATE = 44100;

/** Frequency for binary 0 (Hz) — within common speaker/mic range */
export const FREQ_ZERO = 1800;

/** Frequency for binary 1 (Hz) */
export const FREQ_ONE = 2200;

/** Duration of each bit in seconds — longer = more robust to noise */
export const BIT_DURATION_SEC = 0.06;

/** Preamble: 0x55 repeated (alternating bits for sync). Length in bytes. */
export const PREAMBLE_BYTES = 4;

/** Bytes used for payload length (big-endian). 3 bytes = up to 16MB */
export const LENGTH_BYTES = 3;

/** Max payload size we support (bytes) — up to 5 MB for acoustic transfer */
export const MAX_PAYLOAD_BYTES = 5 * 1024 * 1024;

/** Max upload file size (bytes) — 5 MB */
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

/** Error correction: repeat each bit N times, decode by majority */
export const BIT_REPETITION = 2;
