import Link from "next/link";
import { Send, Mic, ArrowRight, Waves } from "lucide-react";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-white">
      {/* Top safe area for notch / status bar */}
      <div className="h-[env(safe-area-inset-top)] min-h-0" aria-hidden />

      <main className="mx-auto max-w-xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 sm:max-w-2xl sm:px-6 sm:pt-12 md:pt-16">
        {/* Hero */}
        <header className="animate-fade-in text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-zinc-400 sm:text-sm">
            Acoustic image transfer
          </p>
          <h1 className="mt-4 text-[2.25rem] font-semibold leading-tight tracking-tight text-black sm:mt-6 sm:text-4xl md:text-[2.75rem]">
            Send images
            <br />
            <span className="text-zinc-600">through sound.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base text-zinc-500 sm:mt-6 sm:text-lg">
            Encode an image into audio, play it from your speaker, and decode it
            on another device with the microphone. No cables, no cloud.
          </p>
        </header>

        {/* How it works — minimal strip */}
        <section
          className="animate-fade-in animate-fill-both animate-delay-2 mt-10 flex items-center justify-center gap-2 text-zinc-400 sm:mt-12"
          aria-hidden
        >
          <Waves className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.5} />
          <span className="text-xs sm:text-sm">Speaker → Air → Microphone</span>
        </section>

        {/* Primary CTAs — large touch targets, stacked on mobile */}
        <nav
          className="animate-fade-in animate-fill-both animate-delay-3 mt-12 flex flex-col gap-4 sm:mt-14 sm:grid sm:grid-cols-2 sm:gap-6"
          aria-label="Main actions"
        >
          <Link
            href="/send"
            className="group flex min-h-[7rem] flex-col justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-6 transition-all duration-200 active:scale-[0.98] sm:min-h-[8rem] sm:py-8 md:rounded-2xl md:border-zinc-200 md:py-10 md:transition-colors md:hover:border-zinc-300 md:hover:bg-zinc-50/80"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-200 text-black transition-colors group-hover:border-zinc-300 group-hover:bg-zinc-100 sm:h-16 sm:w-16">
              <Send className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.8} />
            </span>
            <span className="mt-4 text-xl font-semibold text-black sm:text-2xl">
              Send
            </span>
            <span className="mt-1 text-sm text-zinc-500 sm:text-base">
              Upload an image and play as sound
            </span>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-zinc-400 group-hover:text-black md:mt-4">
              Open
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>

          <Link
            href="/receive"
            className="group flex min-h-[7rem] flex-col justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-6 transition-all duration-200 active:scale-[0.98] sm:min-h-[8rem] sm:py-8 md:rounded-2xl md:border-zinc-200 md:py-10 md:transition-colors md:hover:border-zinc-300 md:hover:bg-zinc-50/80"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-200 text-black transition-colors group-hover:border-zinc-300 group-hover:bg-zinc-100 sm:h-16 sm:w-16">
              <Mic className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.8} />
            </span>
            <span className="mt-4 text-xl font-semibold text-black sm:text-2xl">
              Receive
            </span>
            <span className="mt-1 text-sm text-zinc-500 sm:text-base">
              Listen with your mic and decode the image
            </span>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-zinc-400 group-hover:text-black md:mt-4">
              Open
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </nav>

        {/* Footer — minimal */}
        <footer className="animate-fade-in-up animate-fill-both animate-delay-4 mt-16 border-t border-zinc-100 pt-8 text-center sm:mt-20">
          <p className="text-xs text-zinc-400">
            Use a small image and keep devices close for best results.
          </p>
        </footer>
      </main>
    </div>
  );
}
