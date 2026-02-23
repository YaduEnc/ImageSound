"use client";

import { useMemo } from "react";

interface WaveformProps {
  samples: Float32Array;
  width: number;
  height: number;
  className?: string;
  progress?: number; // 0..1, optional; shows a progress bar below when < 1
}

export function Waveform({
  samples,
  width,
  height,
  className = "",
  progress = 1,
}: WaveformProps) {
  const path = useMemo(() => {
    if (samples.length === 0) return "";
    const step = Math.max(1, Math.floor(samples.length / width));
    const mid = height / 2;
    let d = `M 0 ${mid}`;
    for (let i = 0; i < width; i++) {
      const idx = Math.min(i * step, samples.length - 1);
      const v = samples[idx] ?? 0;
      const y = mid - (v * mid * 0.8);
      d += ` L ${i} ${y}`;
    }
    d += ` L ${width} ${mid} Z`;
    return d;
  }, [samples, width, height]);

  return (
    <div className={className}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-hidden rounded-lg bg-zinc-50"
      >
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
          className="text-zinc-300"
        />
      </svg>
      {progress < 1 && progress > 0 && (
        <div
          className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-200"
          role="progressbar"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-black transition-all duration-150"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
