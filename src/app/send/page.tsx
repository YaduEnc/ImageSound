"use client";

import { useCallback, useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Upload, Music, Play } from "lucide-react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Waveform } from "@/components/Waveform";
import { imageFileToPacketBits } from "@/lib/fskEncoder";
import { playFskBits, fskBitsToSamples } from "@/lib/audioGenerator";
import { BIT_DURATION_SEC, MAX_FILE_SIZE_BYTES } from "@/lib/constants";

export default function SendPage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [bits, setBits] = useState<number[] | null>(null);
  const [samples, setSamples] = useState<Float32Array | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playProgress, setPlayProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [waveformWidth, setWaveformWidth] = useState(600);
  useEffect(() => {
    const update = () => setWaveformWidth(Math.min(600, window.innerWidth - 32));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      setBits(null);
      setSamples(null);
      setPlayProgress(0);
      const f = e.target.files?.[0];
      if (!f) {
        setFile(null);
        setPreviewUrl(null);
        return;
      }
      if (!f.type.startsWith("image/")) {
        setError("Please select an image file (PNG, JPEG, etc.).");
        return;
      }
      if (f.size > MAX_FILE_SIZE_BYTES) {
        setError(`File is too large. Maximum size is 5 MB (${(f.size / 1024 / 1024).toFixed(1)} MB selected).`);
        return;
      }
      setFile(f);
      setPreviewUrl(URL.createObjectURL(f));
    },
    []
  );

  const handleConvert = useCallback(async () => {
    if (!file) {
      setError("Select an image first.");
      return;
    }
    setError(null);
    setIsConverting(true);
    try {
      const { bits: b } = await imageFileToPacketBits(file);
      setBits(b);
      setSamples(fskBitsToSamples(b));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed.");
    } finally {
      setIsConverting(false);
    }
  }, [file]);

  const handlePlay = useCallback(async () => {
    if (!bits || bits.length === 0) return;
    setError(null);
    setIsPlaying(true);
    setPlayProgress(0);
    try {
      const ctx = audioContextRef.current ?? new AudioContext();
      if (!audioContextRef.current) audioContextRef.current = ctx;
      await playFskBits(bits, ctx, (current, total) => {
        setPlayProgress(total > 0 ? current / total : 0);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Playback failed.");
    } finally {
      setIsPlaying(false);
      setPlayProgress(1);
    }
  }, [bits]);

  const estimatedDuration =
    bits != null ? bits.length * BIT_DURATION_SEC : 0;

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-2xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 sm:py-12">
        <Link
          href="/"
          className="mb-6 inline-flex min-h-[44px] min-w-[44px] items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-black sm:mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <h1 className="text-2xl font-semibold tracking-tight text-black">
          Send
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Upload an image, convert to audio, then play through your speaker.
        </p>

        <div className="mt-8 space-y-6">
          <Card>
            <label className="block text-sm font-medium text-black">
              Upload image (max 5 MB)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="mt-2 block w-full text-sm text-zinc-500 file:mr-4 file:rounded-lg file:border file:border-zinc-200 file:bg-zinc-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-black hover:file:bg-zinc-100"
            />
            {previewUrl && (
              <div className="mt-4 flex justify-center">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-48 rounded-lg border border-zinc-200 object-contain"
                />
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium text-black">
                  Convert to audio
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Encodes image as FSK tones. Large images (up to 5 MB) are
                  compressed automatically.
                </p>
              </div>
              <Button
                variant="secondary"
                icon={!isConverting ? <Music className="h-4 w-4" /> : undefined}
                onClick={handleConvert}
                disabled={!file || isConverting}
                loading={isConverting}
              >
                {isConverting ? "Converting…" : "Convert"}
              </Button>
            </div>
            {samples && (
              <div className="mt-4">
                <div className="w-full max-w-full overflow-hidden">
                  <Waveform
                    samples={samples}
                    width={waveformWidth}
                    height={80}
                    progress={playProgress}
                  />
                </div>
                <p className="mt-2 text-xs text-zinc-500">
                  Duration: ~{estimatedDuration.toFixed(1)} s
                </p>
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium text-black">
                  Play transmission
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Place the receiving device&apos;s microphone near this speaker.
                </p>
              </div>
              <Button
                variant="primary"
                icon={<Play className="h-4 w-4" />}
                onClick={handlePlay}
                disabled={!bits || isPlaying}
                loading={isPlaying}
              >
                {isPlaying ? "Playing…" : "Play"}
              </Button>
            </div>
          </Card>

          {error && (
            <div
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
