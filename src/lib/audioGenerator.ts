/**
 * Web Audio API: generate FSK tones from a bit sequence.
 * Uses OscillatorNode for clean sine waves at FREQ_ZERO and FREQ_ONE.
 */

import {
  SAMPLE_RATE,
  FREQ_ZERO,
  FREQ_ONE,
  BIT_DURATION_SEC,
} from "./constants";

export type PlaybackProgress = (currentBit: number, totalBits: number) => void;

/**
 * Schedule FSK tones for the given bits and play.
 * Calls onProgress periodically and resolves when done.
 */
export function playFskBits(
  bits: number[],
  audioContext: AudioContext,
  onProgress?: PlaybackProgress
): Promise<void> {
  return new Promise((resolve, reject) => {
    const duration = BIT_DURATION_SEC;
    const totalDuration = bits.length * duration;
    let currentTime = audioContext.currentTime;

    const gainNode = audioContext.createGain();
    gainNode.gain.value = 0.3;
    gainNode.connect(audioContext.destination);

    let scheduled = 0;
    for (let i = 0; i < bits.length; i++) {
      const freq = bits[i] === 0 ? FREQ_ZERO : FREQ_ONE;
      const osc = audioContext.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gainNode);
      osc.start(currentTime);
      osc.stop(currentTime + duration);
      currentTime += duration;
      scheduled++;
      if (onProgress && scheduled % 10 === 0) {
        try {
          onProgress(scheduled, bits.length);
        } catch (_) {}
      }
    }

    if (onProgress) {
      onProgress(bits.length, bits.length);
    }

    setTimeout(() => resolve(), totalDuration * 1000 + 100);
  });
}

/**
 * Generate raw Float32 samples for the entire FSK sequence (for waveform display).
 * Returns samples at SAMPLE_RATE.
 */
export function fskBitsToSamples(bits: number[]): Float32Array {
  const samplesPerBit = Math.round(SAMPLE_RATE * BIT_DURATION_SEC);
  const totalSamples = bits.length * samplesPerBit;
  const samples = new Float32Array(totalSamples);
  let offset = 0;
  for (const bit of bits) {
    const freq = bit === 0 ? FREQ_ZERO : FREQ_ONE;
    const omega = (2 * Math.PI * freq) / SAMPLE_RATE;
    for (let i = 0; i < samplesPerBit; i++) {
      samples[offset++] = 0.3 * Math.sin(omega * i);
    }
  }
  return samples;
}
