"use client";

import Link from "next/link";
import {
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Flame,
  Heart,
  HelpCircle,
  Home,
  Lock,
  Mic,
  Sparkles,
  Star,
  Sun,
  Users,
  Utensils,
  Waves,
  Zap,
} from "lucide-react";
import { useState } from "react";
import {
  ALL_LESSONS,
  ROADMAP_TO_500,
  TOTAL_TARGET_WORDS,
  UNITS,
  WORDS,
} from "@/data/curriculum";
import { useApp } from "@/components/AppProvider";
import { ProgressRing } from "@/components/ProgressRing";
import { TactileButton } from "@/components/TactileButton";
import type { LessonMeta, UnitMeta } from "@/types/curriculum";

const UNIT_STYLES: Record<
  UnitMeta["color"],
  {
    banner: string;
    bannerBorder: string;
    nodeActive: string;
    nodeActiveBorder: string;
    badgeText: string;
    ring: string;
  }
> = {
  emerald: {
    banner: "bg-emerald-500",
    bannerBorder: "border-emerald-600",
    nodeActive: "bg-emerald-500",
    nodeActiveBorder: "border-emerald-700",
    badgeText: "text-emerald-700",
    ring: "ring-emerald-200",
  },
  sky: {
    banner: "bg-sky-500",
    bannerBorder: "border-sky-600",
    nodeActive: "bg-sky-500",
    nodeActiveBorder: "border-sky-700",
    badgeText: "text-sky-700",
    ring: "ring-sky-200",
  },
  amber: {
    banner: "bg-amber-500",
    bannerBorder: "border-amber-600",
    nodeActive: "bg-amber-500",
    nodeActiveBorder: "border-amber-700",
    badgeText: "text-amber-700",
    ring: "ring-amber-200",
  },
  violet: {
    banner: "bg-violet-500",
    bannerBorder: "border-violet-600",
    nodeActive: "bg-violet-500",
    nodeActiveBorder: "border-violet-700",
    badgeText: "text-violet-700",
    ring: "ring-violet-200",
  },
  rose: {
    banner: "bg-rose-500",
    bannerBorder: "border-rose-600",
    nodeActive: "bg-rose-500",
    nodeActiveBorder: "border-rose-700",
    badgeText: "text-rose-700",
    ring: "ring-rose-200",
  },
};

function LessonIcon({ icon }: { icon: LessonMeta["icon"] }) {
  const cls = "w-8 h-8 text-white";
  switch (icon) {
    case "wave":
      return <Waves className={cls} strokeWidth={2.5} />;
    case "sun":
      return <Sun className={cls} strokeWidth={2.5} />;
    case "users":
      return <Users className={cls} strokeWidth={2.5} />;
    case "heart":
      return <Heart className={cls} strokeWidth={2.5} />;
    case "utensils":
      return <Utensils className={cls} strokeWidth={2.5} />;
    case "sparkles":
      return <Sparkles className={cls} strokeWidth={2.5} />;
    case "help":
      return <HelpCircle className={cls} strokeWidth={2.5} />;
    case "star":
      return <Star className={cls} strokeWidth={2.5} />;
    case "home":
      return <Home className={cls} strokeWidth={2.5} />;
    case "clock":
      return <Clock className={cls} strokeWidth={2.5} />;
  }
}

export function LearningPath() {
  const {
    progress,
    hydrated,
    displayStreak,
    syncStatus,
    openSignInModal,
  } = useApp();
  const [openGuideId, setOpenGuideId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const isSignedIn = hydrated && progress.user.provider === "google";

  const completedLessons = hydrated ? progress.completedLessons : {};
  const completedCount = Object.keys(completedLessons).length;
  const learnedWordsCount = hydrated
    ? Object.values(progress.wordMastery).filter((m) => m.level >= 1).length
    : 0;
  const masteredWordsCount = hydrated
    ? Object.values(progress.wordMastery).filter((m) => m.level >= 3).length
    : 0;

  // Determine the next recommended lesson
  const nextLessonOrder = (() => {
    const firstUnfinished = ALL_LESSONS.find((l) => !completedLessons[l.id]);
    return firstUnfinished ? firstUnfinished.order : ALL_LESSONS.length + 1;
  })();

  const isLessonUnlocked = (lesson: LessonMeta) => {
    if (lesson.order === 1) return true;
    const prev = ALL_LESSONS.find((l) => l.order === lesson.order - 1);
    return Boolean(prev && completedLessons[prev.id]);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 sm:py-8">
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-8 items-start">
        {/* Main Winding Lesson Path */}
        <div className="space-y-8 min-w-0">
          {/* Welcome Intro Strip */}
          <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-600">
                <Sparkles className="w-3.5 h-3.5" />
                Top 500 Bisaya (Cebuano) Course
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Maayong adlaw!{" "}
                <span className="text-slate-500 font-bold text-lg sm:text-xl">
                  (Good day!)
                </span>
              </h1>
              <p className="text-sm font-semibold text-slate-500">
                Start with the first <strong className="text-slate-700">50 essential words</strong> — listen, speak aloud, and build progress at your own pace.
              </p>
            </div>
            <Link
              href={`/lesson/${ALL_LESSONS.find((l) => l.order === nextLessonOrder)?.id ?? "lesson-1-1"}`}
              className="shrink-0"
            >
              <TactileButton variant="primary" size="md" fullWidth>
                {completedCount === 0 ? "Start Lesson 1" : "Continue Path"}
              </TactileButton>
            </Link>
          </div>

          {/* Mobile Compact Daily Progress Card */}
          <div className="xl:hidden grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white border-2 border-slate-200 p-3.5 flex items-center gap-3">
              <ProgressRing
                value={hydrated ? progress.dailyXp : 0}
                max={hydrated ? progress.dailyGoalXp : 40}
                size={46}
                strokeWidth={5}
                colorClass="text-amber-400"
              >
                <Zap className="w-4 h-4 fill-amber-400 text-amber-500" />
              </ProgressRing>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Daily Goal
                </p>
                <p className="text-sm font-black text-slate-800">
                  {hydrated ? progress.dailyXp : 0}/{hydrated ? progress.dailyGoalXp : 40} XP
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-white border-2 border-slate-200 p-3.5 flex items-center gap-3">
              <div className="h-[46px] w-[46px] rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Words
                </p>
                <p className="text-sm font-black text-slate-800">
                  {learnedWordsCount} / {WORDS.length}
                </p>
              </div>
            </div>
          </div>

          {/* Units 1–5 (Active 50 Words) */}
          {UNITS.map((unit) => {
            const style = UNIT_STYLES[unit.color];
            const guideOpen = openGuideId === unit.id;
            const unitDoneCount = unit.lessons.filter(
              (l) => completedLessons[l.id]
            ).length;

            return (
              <section key={unit.id} className="space-y-6">
                {/* Unit Header Banner */}
                <div
                  className={`rounded-3xl border-b-4 p-5 text-white shadow-sm ${style.banner} ${style.bannerBorder}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white/85 mb-1">
                        <span>Unit {unit.number}</span>
                        <span>•</span>
                        <span>{unit.rangeLabel}</span>
                        <span>•</span>
                        <span>
                          {unitDoneCount}/{unit.lessons.length} done
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                        {unit.title}
                      </h2>
                      <p className="text-sm font-semibold text-white/90 mt-0.5">
                        {unit.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenGuideId(guideOpen ? null : unit.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-white/30 bg-white/15 hover:bg-white/25 px-3 py-2 text-xs font-extrabold uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span className="hidden sm:inline">Tip</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${guideOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  </div>

                  {guideOpen ? (
                    <div className="mt-4 rounded-2xl bg-black/15 px-4 py-3 text-sm font-semibold text-white/95 animate-pop-in">
                      {unit.guidebookNote}
                    </div>
                  ) : null}
                </div>

                {/* Curving Lesson Nodes */}
                <div className="relative flex flex-col items-center gap-7 py-2">
                  {unit.lessons.map((lesson, idx) => {
                    const completed = Boolean(completedLessons[lesson.id]);
                    const unlocked = isLessonUnlocked(lesson);
                    const isNext = lesson.order === nextLessonOrder;
                    const offsetClass =
                      idx % 2 === 0 ? "-translate-x-7 sm:-translate-x-10" : "translate-x-7 sm:translate-x-10";
                    const selected = selectedLessonId === lesson.id;

                    return (
                      <div
                        key={lesson.id}
                        className={`relative flex flex-col items-center ${offsetClass}`}
                      >
                        {/* Floating START badge on current next lesson */}
                        {isNext ? (
                          <div className="mb-2 px-3 py-1 rounded-xl bg-white border-2 border-slate-200 shadow-sm text-xs font-black uppercase tracking-wider text-emerald-600 animate-float-slow">
                            Start
                          </div>
                        ) : null}

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedLessonId(selected ? null : lesson.id)
                          }
                          aria-label={`${lesson.title}${completed ? " (completed)" : unlocked ? " (available)" : " (locked)"}`}
                          className={[
                            "relative h-20 w-20 rounded-full border-b-[6px] flex items-center justify-center transition-all cursor-pointer active:translate-y-1 active:border-b-2",
                            completed
                              ? "bg-amber-400 border-amber-500 hover:bg-amber-300"
                              : unlocked
                              ? `${style.nodeActive} ${style.nodeActiveBorder} hover:brightness-105 ${isNext ? `ring-8 ${style.ring}` : ""}`
                              : "bg-slate-200 border-slate-300 hover:bg-slate-300/80",
                          ].join(" ")}
                        >
                          {completed ? (
                            <Check className="w-9 h-9 text-amber-950" strokeWidth={3.5} />
                          ) : unlocked ? (
                            <LessonIcon icon={lesson.icon} />
                          ) : (
                            <Lock className="w-7 h-7 text-slate-400" strokeWidth={2.5} />
                          )}
                        </button>

                        <div className="mt-2.5 text-center max-w-[190px]">
                          <p
                            className={`text-sm font-black ${
                              unlocked ? "text-slate-800" : "text-slate-400"
                            }`}
                          >
                            {lesson.title}
                          </p>
                          <p className="text-[11px] font-bold text-slate-400 leading-snug">
                            +{lesson.xpReward} XP • 5 words
                          </p>
                        </div>

                        {/* Popover Card on Node Tap */}
                        {selected ? (
                          <div className="mt-3 w-64 rounded-2xl bg-white border-2 border-slate-200 shadow-xl p-4 text-left z-20 animate-pop-in">
                            <p
                              className={`text-[11px] font-extrabold uppercase tracking-wider ${style.badgeText}`}
                            >
                              Lesson {lesson.order} • {lesson.xpReward} XP
                            </p>
                            <h3 className="text-lg font-black text-slate-900">
                              {lesson.title}
                            </h3>
                            <p className="text-xs font-semibold text-slate-500 mt-1 mb-3">
                              {lesson.subtitle}
                            </p>

                            {completed ? (
                              <p className="text-xs font-bold text-amber-600 mb-3">
                                Completed • Best accuracy{" "}
                                {completedLessons[lesson.id].bestAccuracy}%
                              </p>
                            ) : null}

                            {unlocked ? (
                              <Link href={`/lesson/${lesson.id}`}>
                                <TactileButton
                                  fullWidth
                                  size="sm"
                                  variant={completed ? "amber" : "primary"}
                                >
                                  {completed ? "Practice Again" : "Start Lesson"}
                                </TactileButton>
                              </Link>
                            ) : (
                              <div className="space-y-2">
                                <p className="text-xs font-semibold text-slate-500">
                                  Finish Lesson {lesson.order - 1} first to unlock this step, or jump straight in!
                                </p>
                                <Link href={`/lesson/${lesson.id}`}>
                                  <TactileButton
                                    fullWidth
                                    size="sm"
                                    variant="secondary"
                                  >
                                    Preview & Jump In
                                  </TactileButton>
                                </Link>
                              </div>
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Roadmap Preview to 500 Words */}
          <section className="pt-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Roadmap to 500 Words
                </h2>
                <p className="text-sm font-semibold text-slate-500">
                  You&apos;re starting with the top 50. Next waves unlock as we expand the course.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-slate-200 px-3 py-1 text-xs font-extrabold text-slate-600">
                50 / {TOTAL_TARGET_WORDS} live
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROADMAP_TO_500.map((r) => (
                <div
                  key={r.number}
                  className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100/70 p-4 flex items-start gap-3"
                >
                  <div className="h-9 w-9 rounded-xl bg-slate-200 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Unit {r.number} • {r.rangeLabel}
                    </p>
                    <p className="text-sm font-black text-slate-700">
                      {r.title}
                    </p>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5 leading-snug">
                      {r.topics}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Desktop Right Sidebar Stats */}
        <aside className="hidden xl:flex flex-col gap-4 sticky top-6">
          {/* Streak & XP */}
          <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-11 w-11 rounded-2xl bg-orange-50 flex items-center justify-center">
                  <Flame className="w-6 h-6 fill-orange-400 text-orange-500" />
                </div>
                <div>
                  <p className="text-xl font-black text-slate-900 leading-none">
                    {displayStreak}
                  </p>
                  <p className="text-xs font-bold text-slate-400 mt-0.5">
                    Day streak
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="h-11 w-11 rounded-2xl bg-amber-50 flex items-center justify-center">
                  <Zap className="w-6 h-6 fill-amber-400 text-amber-500" />
                </div>
                <div>
                  <p className="text-xl font-black text-slate-900 leading-none">
                    {hydrated ? progress.xp : 0}
                  </p>
                  <p className="text-xs font-bold text-slate-400 mt-0.5">
                    Total XP
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t-2 border-slate-100 flex items-center gap-4">
              <ProgressRing
                value={hydrated ? progress.dailyXp : 0}
                max={hydrated ? progress.dailyGoalXp : 40}
                size={62}
                strokeWidth={6}
                colorClass="text-amber-400"
              >
                <span className="text-xs font-black text-slate-700">
                  {Math.min(
                    100,
                    Math.round(
                      ((hydrated ? progress.dailyXp : 0) /
                        (hydrated ? progress.dailyGoalXp : 40)) *
                        100
                    )
                  )}
                  %
                </span>
              </ProgressRing>
              <div>
                <p className="text-sm font-black text-slate-900">Daily Goal</p>
                <p className="text-xs font-bold text-slate-500">
                  {hydrated ? progress.dailyXp : 0} /{" "}
                  {hydrated ? progress.dailyGoalXp : 40} XP today
                </p>
              </div>
            </div>
          </div>

          {/* 50-Word Milestone */}
          <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                Top 50 Progress
              </h3>
              <span className="text-xs font-extrabold text-emerald-600">
                {learnedWordsCount} / {WORDS.length}
              </span>
            </div>
            <div className="h-3.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{
                  width: `${Math.round((learnedWordsCount / WORDS.length) * 100)}%`,
                }}
              />
            </div>
            <p className="text-xs font-semibold text-slate-500">
              {masteredWordsCount} mastered • {completedCount}/{ALL_LESSONS.length} lessons completed
            </p>
            <Link href="/practice" className="block pt-1">
              <TactileButton fullWidth size="sm" variant="sky">
                <Mic className="w-4 h-4" />
                Speaking Practice
              </TactileButton>
            </Link>
          </div>

          {/* Sync Status Card */}
          <div className="rounded-3xl bg-sky-50 border-2 border-sky-200 p-5 space-y-2.5">
            <h3 className="text-sm font-black text-sky-900">
              {isSignedIn
                ? syncStatus === "syncing"
                  ? "Syncing progress…"
                  : syncStatus === "error"
                  ? "Cloud sync paused"
                  : "Backed up with Gmail"
                : "Save your progress"}
            </h3>
            <p className="text-xs font-semibold text-sky-800/80 leading-relaxed">
              {isSignedIn
                ? "Your XP, streak, and mastered words sync automatically across devices."
                : "Sign in with Gmail to back up your streak and words across devices."}
            </p>
            <TactileButton
              fullWidth
              size="sm"
              variant="secondary"
              onClick={openSignInModal}
            >
              {isSignedIn ? "Manage Account" : "Sign in with Gmail"}
            </TactileButton>
          </div>
        </aside>
      </div>
    </div>
  );
}
