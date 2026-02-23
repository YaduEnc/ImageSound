# Acoustic Image Transfer

Encode an image into sound, transmit it via speaker, and decode it via microphone. Built with Next.js, TypeScript, and Tailwind CSS.

## Features

- **Send**: Upload an image, convert to FSK audio, visualize waveform, play through speaker
- **Receive**: Start microphone, see real-time frequency visualization, decode and display image
- **Protocol**: Base64 image → binary packet (preamble + length + payload + checksum) → FSK (1800 Hz / 2200 Hz) with bit repetition for error correction

## Tech Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Web Audio API (playback + FFT analysis)
- Lucide icons

## Getting Started

```bash
cd acoustic-image-transfer
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Send** on one device/browser and **Receive** on another (or same with two tabs and different audio in/out).

## Usage Tips

- Use a **small image** (e.g. &lt; 50 KB) for faster transfer
- Place the receiver’s microphone **close to** the sender’s speaker
- Reduce background noise for better decoding

## Deploy

The app is static-friendly and works on Vercel, Netlify, or any Node host. From the project root:

```bash
npm run build && npm run start
```

For Vercel: connect the repo and set the **root directory** to `acoustic-image-transfer` if the app lives in a subfolder. The UI is responsive and uses safe-area insets for notched phones.
