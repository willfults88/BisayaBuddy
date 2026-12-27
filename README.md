# BisayaBuddy

A mobile-friendly, Duolingo-style web app for learning the **Bisaya (Cebuano)** language—built with Next.js App Router, TypeScript, and Tailwind CSS, ready to deploy directly on **Vercel**.

## What's Included

- **Progressive Top 500 Roadmap (First 50 Words Live)**: 5 themed units × 2 bite-sized lessons covering greetings, pronouns, core verbs, questions/descriptors, and daily essentials & time connectors. Units 6–10 preview the expansion to 500 words.
- **Gentle Gamified Loop**: Skill path, XP, daily streaks, daily XP goal ring, word mastery levels (`New → Learning → Familiar → Mastered`), and chime effects — with **no hearts/mistake lockouts**.
- **Interactive Lesson Engine**:
  - Intro word cards with phonetic guides, example sentences, cultural tips, and optional speaking tryouts
  - Meaning, Reverse, and Listening multiple-choice exercises
  - Tactile Pair-Matching games
  - Speaking & Recording exercises (re-queues missed items gently)
- **Stored MP3 Pronunciation Audio**: 101 pre-generated MP3 clips (`public/audio/words/*.mp3` and `public/audio/examples/*.mp3`) synthesized with Microsoft Edge Neural TTS (`fil-PH-BlessicaNeural`, Philippine voice) with pitch-preserved **Slow (0.7x)** playback and automatic Web Speech API fallback for unrecorded text. Regenerate or expand using `scripts/generate_audio.py`:
  ```bash
  pip install edge-tts
  python scripts/generate_audio.py
  # Switch to male voice:
  python scripts/generate_audio.py --voice fil-PH-AngeloNeural --force
  ```
- **In-Browser Voice Recording & Playback**: Record yourself using `MediaRecorder`, see a live audio level meter, play back your voice alongside the target word, and retry — stays private in your browser (never uploaded).
- **Guest Mode + Gmail Sign-In Ready**: Progress persists automatically in `localStorage` via `src/lib/storage.ts`, with a clean auth boundary in `src/lib/auth.ts` ready to wire up Google OAuth (Supabase or Auth.js + Postgres).

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Deploy to Vercel

Push this repository to GitHub/GitLab/Bitbucket and import it in [Vercel](https://vercel.com/new) — zero extra configuration required.

## Next Step: Wiring Gmail (Google) Sign-In

1. Choose **Supabase Auth (Google OAuth + Postgres)** or **Auth.js + Neon/Vercel Postgres**.
2. Add your OAuth credentials as environment variables in Vercel.
3. Replace the guest persistence calls inside `src/lib/storage.ts` and `src/lib/auth.ts` with authenticated cloud reads/writes (migrating existing `localStorage` progress on first sign-in).
