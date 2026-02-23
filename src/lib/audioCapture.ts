/**
 * Microphone capture and FFT-based frequency detection.
 * Uses AnalyserNode to get frequency data and detect dominant frequency per window.
 */

import {
  SAMPLE_RATE,
  FREQ_ZERO,
  FREQ_ONE,
  BIT_DURATION_SEC,
} from "./constants";

const FFT_SIZE = 2048;
const SMOOTHING = 0.5;

/** Bin index for a given frequency at sample rate with FFT_SIZE */
function freqToBin(freq: number): number {
  return Math.round((freq * FFT_SIZE) / SAMPLE_RATE);
}

const binZero = freqToBin(FREQ_ZERO);
const binOne = freqToBin(FREQ_ONE);
const binMargin = 3;

export type FrequencyData = {
  freqs: Float32Array;
  dominantFreq: number | null;
  detectedBit: 0 | 1 | null;
  noiseLevel: number;
};

export type CaptureCallbacks = {
  onFrequencyData?: (data: FrequencyData) => void;
  onBitDetected?: (bit: 0 | 1) => void;
  onError?: (err: Error) => void;
};

/**
 * Get dominant frequency in a narrow band around FREQ_ZERO and FREQ_ONE.
 * Returns magnitude at zero band, magnitude at one band, and overall noise (other bins).
 */
function getBandMagnitudes(
  freqData: Float32Array,
  zeroBin: number,
  oneBin: number,
  margin: number
): { magZero: number; magOne: number; noise: number } {
  let magZero = 0,
    magOne = 0,
    noise = 0;
  const len = freqData.length;
  for (let i = 0; i < len; i++) {
    const m = freqData[i] ?? 0;
    if (i >= zeroBin - margin && i <= zeroBin + margin) {
      magZero += m;
    } else if (i >= oneBin - margin && i <= oneBin + margin) {
      magOne += m;
    } else {
      noise += m;
    }
  }
  return { magZero, magOne, noise };
}

/**
 * Detect bit from magnitude ratio. Returns 0, 1, or null if unclear.
 */
export function detectBitFromMagnitudes(
  magZero: number,
  magOne: number,
  noiseThreshold: number
): 0 | 1 | null {
  if (magZero < noiseThreshold && magOne < noiseThreshold) return null;
  if (magZero > magOne * 1.2) return 0;
  if (magOne > magZero * 1.2) return 1;
  return null;
}

/**
 * Start microphone capture, run FFT, and call onFrequencyData at ~60fps.
 * Optionally run bit detection with BIT_DURATION and call onBitDetected.
 */
export async function startCapture(
  callbacks: CaptureCallbacks
): Promise<{ stop: () => void; context: AudioContext }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const context = new AudioContext({ sampleRate: SAMPLE_RATE });
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  analyser.smoothingTimeConstant = SMOOTHING;
  analyser.minDecibels = -90;
  analyser.maxDecibels = -10;
  source.connect(analyser);

  const freqData = new Float32Array(analyser.frequencyBinCount);
  let animationId: number;
  let lastBitTime = 0;
  const bitDurationMs = BIT_DURATION_SEC * 1000;
  let accumulatedMagZero = 0,
    accumulatedMagOne = 0,
    sampleCount = 0;

  const tick = () => {
    analyser.getFloatFrequencyData(freqData);
    const { magZero, magOne, noise } = getBandMagnitudes(
      freqData,
      binZero,
      binOne,
      binMargin
    );
    const avgNoise = noise / Math.max(1, freqData.length);
    const bit = detectBitFromMagnitudes(magZero, magOne, 0.15);
    const dominantFreq =
      bit === 0 ? FREQ_ZERO : bit === 1 ? FREQ_ONE : null;

    callbacks.onFrequencyData?.({
      freqs: new Float32Array(freqData),
      dominantFreq,
      detectedBit: bit ?? null,
      noiseLevel: avgNoise,
    });

    const now = Date.now();
    accumulatedMagZero += magZero;
    accumulatedMagOne += magOne;
    sampleCount++;

    if (now - lastBitTime >= bitDurationMs && sampleCount > 0) {
      const avgZero = accumulatedMagZero / sampleCount;
      const avgOne = accumulatedMagOne / sampleCount;
      const detected = detectBitFromMagnitudes(avgZero, avgOne, 0.1);
      if (detected !== null) {
        callbacks.onBitDetected?.(detected);
      }
      lastBitTime = now;
      accumulatedMagZero = 0;
      accumulatedMagOne = 0;
      sampleCount = 0;
    }

    animationId = requestAnimationFrame(tick);
  };

  tick();

  const stop = () => {
    cancelAnimationFrame(animationId);
    stream.getTracks().forEach((t) => t.stop());
    context.close();
  };

  return { stop, context };
}
