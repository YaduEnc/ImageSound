"use client";

import { useMemo } from "react";

interface FrequencyBarsProps {
  freqs: Float32Array;
  width: number;
  height: number;
  dominantFreq: number | null;
  className?: string;
}

const MIN_DB = -80;
const MAX_DB = -20;

export function FrequencyBars({
  freqs,
  width,
  height,
  dominantFreq,
  className = "",
}: FrequencyBarsProps) {
  const bars = useMemo(() => {
    const binCount = Math.min(64, Math.floor(width / 4));
    const step = Math.floor(freqs.length / binCount);
    const result: { value: number; isDominant: boolean }[] = [];
    for (let i = 0; i < binCount; i++) {
      let sum = 0;
      for (let j = 0; j < step; j++) {
        const v = freqs[i * step + j];
        sum += typeof v === "number" && !Number.isNaN(v) ? v : MIN_DB;
      }
      const avg = sum / step;
      const normalized = Math.max(
        0,
        Math.min(1, (avg - MIN_DB) / (MAX_DB - MIN_DB))
      );
      result.push({
        value: normalized,
        isDominant: false,
      });
    }
    return result;
  }, [freqs, width]);

  const barWidth = width / bars.length - 1;

  return (
    <div className={className}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-hidden rounded-lg bg-zinc-50"
      >
        {bars.map((bar, i) => (
          <rect
            key={i}
            x={i * (barWidth + 1)}
            y={height - bar.value * height * 0.9}
            width={barWidth}
            height={bar.value * height * 0.9}
            fill={bar.isDominant ? "black" : "currentColor"}
            className="text-zinc-300 transition-all duration-75"
          />
        ))}
      </svg>
    </div>
  );
}
