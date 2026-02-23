"use client";

import { useCallback, useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Mic, AlertCircle } from "lucide-react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { FrequencyBars } from "@/components/FrequencyBars";
import { startCapture } from "@/lib/audioCapture";
import { decodePacket, payloadToDataUrl } from "@/lib/fskDecoder";
import { BIT_REPETITION } from "@/lib/constants";
import type { FrequencyData } from "@/lib/audioCapture";

type DecodeStatus =
  | "idle"
  | "listening"
  | "syncing"
  | "receiving"
  | "decoding"
  | "success"
  | "error";

export default function ReceivePage() {
  const [status, setStatus] = useState<DecodeStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [noiseLevel, setNoiseLevel] = useState<number>(0);
  const [freqData, setFreqData] = useState<FrequencyData | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const bitsRef = useRef<number[]>([]);
  const [vizWidth, setVizWidth] = useState(600);
  useEffect(() => {
    const update = () => setVizWidth(Math.min(600, window.innerWidth - 32));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const stopListening = useCallback(() => {
    if (stopRef.current) {
      stopRef.current();
      stopRef.current = null;
    }
    setStatus((s) => (s === "listening" || s === "syncing" || s === "receiving" ? "idle" : s));
  }, []);

  useEffect(() => {
    return () => {
      if (stopRef.current) stopRef.current();
    };
  }, []);

  const handleStartListening = useCallback(async () => {
    setError(null);
    setImageUrl(null);
    bitsRef.current = [];
    setStatus("listening");

    try {
      const { stop } = await startCapture({
        onFrequencyData: (data) => {
          setFreqData(data);
          setNoiseLevel(data.noiseLevel);
        },
        onBitDetected: (bit) => {
          for (let i = 0; i < BIT_REPETITION; i++) bitsRef.current.push(bit);
          setStatus("receiving");
        },
      });
      stopRef.current = stop;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Microphone access denied.");
      setStatus("error");
    }
  }, []);

  const handleDecode = useCallback(() => {
    stopListening();
    setStatus("decoding");
    const bits = bitsRef.current;
    if (bits.length < 100) {
      setError("Not enough data received. Try again and keep the mic close to the speaker.");
      setStatus("error");
      return;
    }
    const result = decodePacket(bits);
    if (result.ok) {
      try {
        const url = payloadToDataUrl(result.payload);
        setImageUrl(url);
        setError(null);
        setStatus("success");
      } catch {
        setError("Decoded data is not a valid image.");
        setStatus("error");
      }
    } else {
      setError(result.error);
      setStatus("error");
    }
  }, [stopListening]);

  const handleRetry = useCallback(() => {
    setError(null);
    setImageUrl(null);
    setStatus("idle");
    bitsRef.current = [];
  }, []);

  const statusLabel: Record<DecodeStatus, string> = {
    idle: "Ready",
    listening: "Listening…",
    syncing: "Syncing…",
    receiving: "Receiving…",
    decoding: "Decoding…",
    success: "Done",
    error: "Error",
  };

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
          Receive
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Start listening, then decode when transmission finishes.
        </p>

        <div className="mt-8 space-y-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium text-black">
                  Microphone
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Allow mic access and place device near the sender&apos;s
                  speaker.
                </p>
              </div>
              <Button
                variant="primary"
                icon={<Mic className="h-4 w-4" />}
                onClick={handleStartListening}
                disabled={status === "listening" || status === "receiving"}
              >
                {status === "listening" || status === "receiving"
                  ? "Listening…"
                  : "Start listening"}
              </Button>
            </div>

            {(status === "listening" || status === "receiving") && freqData && (
              <div className="mt-4">
                <FrequencyBars
                  freqs={freqData.freqs}
                  width={vizWidth}
                  height={120}
                  dominantFreq={freqData.dominantFreq}
                />
                <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                  <span>Status: {statusLabel[status]}</span>
                  {noiseLevel > 0.2 && (
                    <span className="flex items-center gap-1 text-zinc-600">
                      <AlertCircle className="h-3 w-3" />
                      High noise
                    </span>
                  )}
                </div>
              </div>
            )}
          </Card>

          {(status === "listening" || status === "receiving") && (
            <Card>
              <p className="text-sm text-zinc-600">
                When the sender has finished playing the sound, click below to
                decode the received data.
              </p>
              <Button
                variant="secondary"
                className="mt-4"
                onClick={handleDecode}
              >
                Decode received data
              </Button>
            </Card>
          )}

          {imageUrl && status === "success" && (
            <Card>
              <h2 className="text-sm font-medium text-black">
                Reconstructed image
              </h2>
              <div className="mt-4 flex justify-center">
                <img
                  src={imageUrl}
                  alt="Received"
                  className="max-h-96 rounded-lg border border-zinc-200 object-contain"
                />
              </div>
            </Card>
          )}

          {error && (
            <div
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700"
              role="alert"
            >
              {error}
            </div>
          )}

          {(status === "error" || status === "success") && (
            <Button variant="secondary" onClick={handleRetry}>
              Retry
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
