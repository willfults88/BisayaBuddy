"use client";

import { Headphones, Mic, RefreshCw, Shuffle, Sparkles } from "lucide-react";
import { useState } from "react";
import { WORDS } from "@/data/curriculum";
import { buildPracticeExercises } from "@/data/exercises";
import { useApp } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import { AudioButtons } from "@/components/AudioButtons";
import { LessonRunner } from "@/components/LessonRunner";
import { TactileButton } from "@/components/TactileButton";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import type { LessonExercise } from "@/types/curriculum";

export default function PracticePage() {
  const { progress, hydrated, recordWordSpoken, speech } = useApp();
  const [activeSession, setActiveSession] = useState<null | {
    title: string;
    exercises: LessonExercise[];
    xpReward: number;
  }>(null);
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  const spotlightWord = WORDS[spotlightIndex % WORDS.length];

  const startMode = (mode: "mixed" | "listening" | "speaking") => {
    const practicedWords = hydrated
      ? WORDS.filter((w) => (progress.wordMastery[w.id]?.attemptCount ?? 0) > 0)
      : [];
    const sourcePool = practicedWords.length >= 6 ? practicedWords : WORDS;
    const seed = `${mode}-${Date.now()}`;
    const exercises = buildPracticeExercises(sourcePool, mode, seed);
    const title =
      mode === "speaking"
        ? "Speaking Studio Drill"
        : mode === "listening"
        ? "Listening Challenge"
        : "Smart Mixed Review";
    const xpReward = mode === "speaking" ? 20 : 25;
    setActiveSession({ title, exercises, xpReward });
  };

  if (activeSession) {
    return (
      <LessonRunner
        title={activeSession.title}
        exercises={activeSession.exercises}
        xpReward={activeSession.xpReward}
        backHref="/practice"
      />
    );
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-600">
            <Sparkles className="w-3.5 h-3.5" /> Practice & Audio Lab
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Train Your Ear & Voice
          </h1>
          <p className="text-sm font-semibold text-slate-500">
            Quick bite-sized drills using the first 50 words—listen, record yourself, and compare playback anytime.
          </p>
        </div>

        {/* 3 Practice Mode Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 flex flex-col gap-3">
            <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Mic className="w-6 h-6" strokeWidth={2.5} />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-black text-slate-900">
                Speaking Drill
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                6 spoken words & phrases with record-and-compare playback.
              </p>
            </div>
            <TactileButton
              variant="primary"
              size="sm"
              fullWidth
              onClick={() => startMode("speaking")}
            >
              Start (+20 XP)
            </TactileButton>
          </div>

          <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 flex flex-col gap-3">
            <div className="h-12 w-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center">
              <Headphones className="w-6 h-6" strokeWidth={2.5} />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-black text-slate-900">
                Listening Quiz
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                Hear 8 Cebuano words (with Slow mode) and pick the right match.
              </p>
            </div>
            <TactileButton
              variant="sky"
              size="sm"
              fullWidth
              onClick={() => startMode("listening")}
            >
              Start (+25 XP)
            </TactileButton>
          </div>

          <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 flex flex-col gap-3">
            <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Shuffle className="w-6 h-6" strokeWidth={2.5} />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-black text-slate-900">
                Mixed Review
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                Translate, match pairs, listen, and speak in one snappy session.
              </p>
            </div>
            <TactileButton
              variant="amber"
              size="sm"
              fullWidth
              onClick={() => startMode("mixed")}
            >
              Start (+25 XP)
            </TactileButton>
          </div>
        </div>

        {/* Freestyle Word Studio */}
        <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Freestyle Speaking Booth • Word #{spotlightWord.rank}
              </p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">
                {spotlightWord.word}
              </h2>
              <p className="text-sm font-extrabold text-sky-600">
                {spotlightWord.phonetic} —{" "}
                <span className="text-slate-600">
                  {spotlightWord.translation}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSpotlightIndex((i) => (i + 7) % WORDS.length)
              }
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Next word
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
            <div>
              <p className="text-sm font-extrabold text-slate-800">
                {spotlightWord.exampleBisaya}
              </p>
              <p className="text-xs font-semibold text-slate-500">
                {spotlightWord.exampleEnglish}
              </p>
            </div>
            <AudioButtons
              text={spotlightWord.word}
              size="md"
              label="Listen"
            />
          </div>

          <VoiceRecorder
            targetText={spotlightWord.word}
            resetKey={spotlightWord.id}
            onRecorded={() => recordWordSpoken(spotlightWord.id)}
          />

          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3 text-xs font-semibold text-sky-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Active voice:</strong> {speech.voiceQualityLabel}
            </span>
            <a
              href="/profile"
              className="font-extrabold underline text-sky-700"
            >
              Change voice
            </a>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
