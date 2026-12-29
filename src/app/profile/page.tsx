"use client";

import {
  CheckCircle2,
  Cloud,
  Flame,
  RotateCcw,
  Target,
  Trash2,
  Volume2,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { ALL_LESSONS, WORDS } from "@/data/curriculum";
import { useApp } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import { TactileButton } from "@/components/TactileButton";

const DAILY_GOALS = [
  { xp: 20, label: "Casual", desc: "1 lesson / day" },
  { xp: 40, label: "Regular", desc: "2 lessons / day" },
  { xp: 60, label: "Serious", desc: "3 lessons / day" },
];

export default function ProfilePage() {
  const {
    progress,
    hydrated,
    displayStreak,
    syncStatus,
    isSupabaseConfigured,
    openSignInModal,
    signOut,
    updateDailyGoal,
    updateVoiceSettings,
    resetAllProgress,
    speech,
  } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);

  const isSignedIn = hydrated && progress.user.provider === "google";

  const completedCount = hydrated
    ? Object.keys(progress.completedLessons).length
    : 0;
  const masteredCount = hydrated
    ? Object.values(progress.wordMastery).filter((m) => m.level >= 3).length
    : 0;
  const spokenTotal = hydrated
    ? Object.values(progress.wordMastery).reduce(
        (sum, m) => sum + m.spokenCount,
        0
      )
    : 0;

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Profile Header */}
        <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {isSignedIn && progress.user.avatarUrl ? (
              <img
                src={progress.user.avatarUrl}
                alt={progress.user.name}
                className="h-16 w-16 rounded-2xl border-2 border-slate-200 object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-emerald-500 border-b-4 border-emerald-600 flex items-center justify-center text-white text-2xl font-black shrink-0">
                {(hydrated ? progress.user.name : "B").charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-black text-slate-900">
                {hydrated ? progress.user.name : "Bisaya Learner"}
              </h1>
              <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5 mt-0.5">
                <Cloud
                  className={`w-3.5 h-3.5 ${
                    isSignedIn
                      ? syncStatus === "error"
                        ? "text-rose-500"
                        : "text-emerald-500"
                      : "text-amber-500"
                  }`}
                />
                {isSignedIn
                  ? `${progress.user.email ?? "Google account"} • ${
                      syncStatus === "syncing"
                        ? "Syncing…"
                        : syncStatus === "error"
                        ? "Sync paused"
                        : "Synced to cloud"
                    }`
                  : isSupabaseConfigured
                  ? "Guest mode (saved locally)"
                  : "Saved locally in this browser (Guest Mode)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSignedIn ? (
              <TactileButton variant="secondary" size="sm" onClick={signOut}>
                Sign out
              </TactileButton>
            ) : (
              <TactileButton
                variant="secondary"
                size="sm"
                onClick={openSignInModal}
              >
                Sign in with Gmail
              </TactileButton>
            )}
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white border-2 border-slate-200 p-4">
            <Flame className="w-6 h-6 fill-orange-400 text-orange-500 mb-2" />
            <p className="text-2xl font-black text-slate-900">{displayStreak}</p>
            <p className="text-[11px] font-extrabold uppercase text-slate-400">
              Day Streak
            </p>
          </div>
          <div className="rounded-2xl bg-white border-2 border-slate-200 p-4">
            <Zap className="w-6 h-6 fill-amber-400 text-amber-500 mb-2" />
            <p className="text-2xl font-black text-slate-900">
              {hydrated ? progress.xp : 0}
            </p>
            <p className="text-[11px] font-extrabold uppercase text-slate-400">
              Total XP
            </p>
          </div>
          <div className="rounded-2xl bg-white border-2 border-slate-200 p-4">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 mb-2" />
            <p className="text-2xl font-black text-slate-900">
              {completedCount}/{ALL_LESSONS.length}
            </p>
            <p className="text-[11px] font-extrabold uppercase text-slate-400">
              Lessons
            </p>
          </div>
          <div className="rounded-2xl bg-white border-2 border-slate-200 p-4">
            <Target className="w-6 h-6 text-sky-500 mb-2" />
            <p className="text-2xl font-black text-slate-900">
              {masteredCount}/{WORDS.length}
            </p>
            <p className="text-[11px] font-extrabold uppercase text-slate-400">
              Mastered
            </p>
          </div>
        </section>

        <p className="text-xs font-bold text-slate-400 -mt-3 px-1">
          {spokenTotal} speaking recordings completed locally • Longest streak:{" "}
          {hydrated ? progress.longestStreak : 0} days
        </p>

        {/* Daily Goal */}
        <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 space-y-3">
          <h2 className="text-lg font-black text-slate-900">Daily Goal</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {DAILY_GOALS.map((g) => {
              const active = progress.dailyGoalXp === g.xp;
              return (
                <button
                  key={g.xp}
                  type="button"
                  onClick={() => updateDailyGoal(g.xp)}
                  className={[
                    "rounded-2xl border-2 border-b-4 p-3 text-left transition-all cursor-pointer",
                    active
                      ? "bg-amber-50 border-amber-400 text-amber-950"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50",
                  ].join(" ")}
                >
                  <p className="text-sm font-black">{g.label}</p>
                  <p className="text-xs font-bold text-amber-600">
                    {g.xp} XP/day
                  </p>
                  <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                    {g.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Spoken Audio (Stored MP3s + Fallback) Settings */}
        <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-900">
                Spoken Word Audio
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                Playing <strong className="text-emerald-700">{speech.clipCount} stored MP3 clips</strong> generated with <strong>{speech.audioMeta.provider}</strong> (<em>{speech.audioMeta.model}</em>, {speech.audioMeta.voiceLabel}) tuned for Cebuano (Bisaya) pronunciation. Any future unrecorded phrase falls back to your browser voice.
              </p>
            </div>
            <TactileButton
              size="sm"
              variant="sky"
              onClick={() => speech.speak("Maayong buntag! Kumusta ka?")}
            >
              <Volume2 className="w-4 h-4" /> Test
            </TactileButton>
          </div>

          <div className="space-y-3">
            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Fallback Browser Voice (for unrecorded text)
              </span>
              <select
                value={progress.voiceSettings.preferredVoiceURI ?? ""}
                onChange={(e) =>
                  updateVoiceSettings({
                    preferredVoiceURI: e.target.value || null,
                  })
                }
                className="mt-1.5 w-full h-11 px-3 rounded-xl bg-slate-50 border-2 border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:border-sky-500 cursor-pointer"
              >
                <option value="">
                  Auto-select best ({speech.fallbackVoiceLabel})
                </option>
                {speech.voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Speaking Speed
                </span>
                <span className="text-xs font-black text-sky-600 tabular-nums">
                  {progress.voiceSettings.rate.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.2}
                step={0.05}
                value={progress.voiceSettings.rate}
                onChange={(e) =>
                  updateVoiceSettings({ rate: Number(e.target.value) })
                }
                className="mt-2 w-full accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between pt-1 cursor-pointer">
              <span className="text-sm font-extrabold text-slate-700">
                Chime sound effects
              </span>
              <input
                type="checkbox"
                checked={progress.voiceSettings.soundEffects}
                onChange={(e) =>
                  updateVoiceSettings({ soundEffects: e.target.checked })
                }
                className="h-5 w-5 accent-emerald-500 cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Cloud Sync Info */}
        <section className="rounded-3xl bg-sky-50 border-2 border-sky-200 p-5 space-y-2">
          <h2 className="text-base font-black text-sky-900">
            {isSignedIn
              ? "Cloud Sync Active (Supabase + RLS)"
              : "Gmail Sign-In & Cloud Persistence"}
          </h2>
          <p className="text-xs font-semibold text-sky-800/85 leading-relaxed">
            {isSignedIn
              ? "Your XP, streak, completed lessons, and word mastery automatically back up to your private Postgres row protected by Row Level Security. Voice recordings stay locally in your browser."
              : "Built with Supabase Google OAuth + Postgres Row Level Security (safe for public GitHub repos). Only your publishable URL/key live in browser config—see README.md and supabase/schema.sql to connect your project."}
          </p>
        </section>

        {/* Reset Local Progress */}
        <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-slate-800">
              Reset Local Progress
            </h2>
            <p className="text-xs font-semibold text-slate-400">
              Clears XP, streak, and lesson history stored in this browser.
            </p>
          </div>

          {!confirmReset ? (
            <TactileButton
              variant="secondary"
              size="sm"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </TactileButton>
          ) : (
            <div className="flex items-center gap-2">
              <TactileButton
                variant="secondary"
                size="sm"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </TactileButton>
              <TactileButton
                variant="rose"
                size="sm"
                onClick={() => {
                  resetAllProgress();
                  setConfirmReset(false);
                }}
              >
                <Trash2 className="w-4 h-4" /> Confirm
              </TactileButton>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
