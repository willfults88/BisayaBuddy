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
- **Stored MP3 Pronunciation Audio (Gemini 3.8 TTS Default)**: 101 pre-generated MP3 clips (`public/audio/words/*.mp3` and `public/audio/examples/*.mp3`) synthesized with **Google Gemini 3.8 Flash TTS** (`gemini-3.8-flash-tts`, `fil-ph-assistant-1`, directed for natural Cebuano/Bisaya pronunciation) and transcoded via `ffmpeg` to compact 48 kbps MP3s. Includes pitch-preserved **Slow (0.7x)** playback and Web Speech API fallback for unrecorded text. Regenerate or generate audio for new words using `scripts/generate_audio.py`:
  ```bash
  pip install -r scripts/requirements.txt
  # Put GEMINI_API_KEY=... in .env.local (never commit it!)
  python scripts/generate_audio.py             # Generates only new/missing words
  python scripts/generate_audio.py --force     # Regenerates all clips
  python scripts/generate_audio.py --voice fil-ph-assistant-2 --force  # Male voice
  ```
- **In-Browser Voice Recording & Playback**: Record yourself using `MediaRecorder`, see a live audio level meter, play back your voice alongside the target word, and retry — stays private in your browser (never uploaded).
- **Gmail Sign-In & Cloud Persistence (Supabase + RLS)**: Sign in with Google via Supabase Auth to persist XP, streaks, completed lessons, and word mastery in Postgres. Works immediately in Guest Mode (`localStorage`) when env vars aren't set, and automatically merges guest progress on first sign-in.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Enable Gmail Sign-In & Cloud Persistence (Safe for Public GitHub)

This app uses **Supabase Google OAuth + Postgres Row Level Security (RLS)** so **no private secrets ever live in your repo or browser code**. Only the public project URL and publishable/anon key are used in the frontend.

### 1. Create a free Supabase project & run the SQL schema
1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
   - This creates `public.user_progress` and enables **Row Level Security (RLS)** so each signed-in user can only read/write their own row.

### 2. Enable Google OAuth
1. In Google Cloud Console → **APIs & Services → Credentials**, create an **OAuth 2.0 Client ID** (Web application).
   - Add your **Supabase callback URL** under *Authorized redirect URIs*:
     `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
2. In Supabase Dashboard → **Authentication → Providers → Google**:
   - Enable Google and paste your **Client ID** and **Client Secret** (stored safely inside Supabase—never committed to GitHub!).
3. In Supabase Dashboard → **Authentication → URL Configuration**:
   - Set **Site URL** to your production Vercel URL (e.g. `https://bisaya-buddy.vercel.app`).
   - Add **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `https://<your-vercel-domain>/auth/callback`
     - `https://*-<your-vercel-scope>.vercel.app/auth/callback` (optional, for preview deploys)

### 3. Add public env vars locally & on Vercel
Copy [`.env.example`](./.env.example) to `.env.local` (already gitignored!) and fill in values from **Supabase → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
```

Add those same two variables in **Vercel → Project Settings → Environment Variables**, then redeploy.

> **Security reminder for public repos:** Never commit `.env.local`, your Google OAuth Client Secret, or Supabase's `service_role` / secret key to GitHub.
