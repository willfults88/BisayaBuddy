"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ALL_LESSONS, WORDS_BY_ID } from "@/data/curriculum";
import {
  playCorrectSound,
  playGentleRetrySound,
  playLessonCompleteSound,
  playTapSound,
} from "@/lib/soundEffects";
import { useApp } from "@/components/AppProvider";
import { AudioButtons } from "@/components/AudioButtons";
import { TactileButton } from "@/components/TactileButton";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import type {
  ChoiceExercise,
  LessonExercise,
  PairMatchExercise,
} from "@/types/curriculum";

interface LessonRunnerProps {
  title: string;
  exercises: LessonExercise[];
  lessonId?: string; // If provided, marks lesson complete
  xpReward: number;
  backHref?: string;
}

function shuffleStable<T>(arr: T[], seed: string): T[] {
  const copy = [...arr];
  let h = 1779033703;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  for (let i = copy.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    const j = (h >>> 0) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function LessonRunner({
  title,
  exercises: initialExercises,
  lessonId,
  xpReward,
  backHref = "/",
}: LessonRunnerProps) {
  const {
    progress,
    recordWordAttempt,
    recordWordSpoken,
    completeLesson,
    awardPracticeXp,
    speech,
  } = useApp();

  const soundOn = progress.voiceSettings.soundEffects;

  const [queue, setQueue] = useState<LessonExercise[]>(initialExercises);
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);

  // Per-exercise state
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<null | {
    correct: boolean;
    message: string;
    detail?: string;
  }>(null);
  const [hasRecordedCurrent, setHasRecordedCurrent] = useState(false);

  // Stats
  const [totalGraded, setTotalGraded] = useState(0);
  const [correctGraded, setCorrectGraded] = useState(0);
  const [practicedWordIds, setPracticedWordIds] = useState<Set<string>>(
    () => new Set()
  );

  // Pair-match state
  const [selectedBisaya, setSelectedBisaya] = useState<string | null>(null);
  const [selectedEnglish, setSelectedEnglish] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(() => new Set());
  const [wrongPairFlash, setWrongPairFlash] = useState(false);

  const current = queue[index];
  const progressPct = finished
    ? 100
    : Math.min(98, Math.round((index / Math.max(1, queue.length)) * 100));

  const nextLesson = useMemo(() => {
    if (!lessonId) return null;
    const currentMeta = ALL_LESSONS.find((l) => l.id === lessonId);
    if (!currentMeta) return null;
    return ALL_LESSONS.find((l) => l.order === currentMeta.order + 1) ?? null;
  }, [lessonId]);

  const resetExerciseState = () => {
    setSelectedOption(null);
    setFeedback(null);
    setHasRecordedCurrent(false);
    setSelectedBisaya(null);
    setSelectedEnglish(null);
    setMatchedIds(new Set());
    setWrongPairFlash(false);
  };

  // Auto-play audio on listening or intro cards
  useEffect(() => {
    if (finished || !current) return;
    const word = WORDS_BY_ID[current.wordId];
    const timer = setTimeout(() => {
      if (current.type === "listen-choice") {
        speech.speak(current.speakText);
      } else if (current.type === "intro" && word) {
        speech.speak(word.word);
      }
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, finished]);

  const handleFinish = (finalCorrect: number, finalTotal: number) => {
    const accuracy =
      finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 100;
    if (lessonId) {
      completeLesson(lessonId, xpReward, accuracy);
    } else {
      awardPracticeXp(xpReward);
    }
    playLessonCompleteSound(soundOn);
    setFinished(true);
  };

  const advance = () => {
    speech.stop();
    if (index + 1 >= queue.length) {
      handleFinish(correctGraded, totalGraded);
    } else {
      resetExerciseState();
      setIndex((i) => i + 1);
    }
  };

  const handleCheckChoice = (ex: ChoiceExercise) => {
    if (!selectedOption || feedback) return;
    const isCorrect = selectedOption === ex.correctOptionId;
    const correctWord = WORDS_BY_ID[ex.correctOptionId];

    setTotalGraded((t) => t + 1);
    recordWordAttempt(ex.wordId, isCorrect);
    setPracticedWordIds((prev) => new Set(prev).add(ex.wordId));

    if (isCorrect) {
      setCorrectGraded((c) => c + 1);
      playCorrectSound(soundOn);
      setFeedback({
        correct: true,
        message: "Maayo kaayo! (Awesome!)",
        detail: correctWord
          ? `${correctWord.word} = ${correctWord.translation}`
          : undefined,
      });
      speech.speak(ex.speakText);
    } else {
      playGentleRetrySound(soundOn);
      setFeedback({
        correct: false,
        message: "Good try — let's revisit this one!",
        detail: correctWord
          ? `${correctWord.word} (${correctWord.phonetic}) means "${correctWord.translation}".`
          : undefined,
      });
      // Gently re-queue missed card once at the end (no heart penalty!)
      if (!ex.id.includes("-retry")) {
        setQueue((q) => [...q, { ...ex, id: `${ex.id}-retry` }]);
      }
    }
  };

  // Pair matching shuffled columns
  const pairColumns = useMemo(() => {
    if (!current || current.type !== "pair-match") {
      return { left: [], right: [] };
    }
    return {
      left: shuffleStable(current.pairs, current.id + "-L"),
      right: shuffleStable(current.pairs, current.id + "-R"),
    };
  }, [current]);

  const tryMatchPair = (bisayaId: string | null, englishId: string | null) => {
    if (!bisayaId || !englishId || !current || current.type !== "pair-match") {
      return;
    }
    if (bisayaId === englishId) {
      playCorrectSound(soundOn);
      const next = new Set(matchedIds);
      next.add(bisayaId);
      setMatchedIds(next);
      recordWordAttempt(bisayaId, true);
      setPracticedWordIds((prev) => new Set(prev).add(bisayaId));
      setSelectedBisaya(null);
      setSelectedEnglish(null);

      if (next.size === current.pairs.length) {
        setTotalGraded((t) => t + 1);
        setCorrectGraded((c) => c + 1);
        setFeedback({
          correct: true,
          message: "Nindot! You matched every word!",
        });
      }
    } else {
      playGentleRetrySound(soundOn);
      setWrongPairFlash(true);
      setTimeout(() => {
        setWrongPairFlash(false);
        setSelectedBisaya(null);
        setSelectedEnglish(null);
      }, 420);
    }
  };

  // Keyboard shortcuts for fast desktop play
  useEffect(() => {
    if (finished || !current) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        if (feedback) {
          advance();
        } else if (current.type === "intro") {
          advance();
        } else if (
          (current.type === "meaning-choice" ||
            current.type === "listen-choice" ||
            current.type === "reverse-choice") &&
          selectedOption
        ) {
          handleCheckChoice(current);
        }
      }
      if (
        !feedback &&
        (current.type === "meaning-choice" ||
          current.type === "listen-choice" ||
          current.type === "reverse-choice")
      ) {
        const num = Number(e.key);
        if (num >= 1 && num <= current.options.length) {
          setSelectedOption(current.options[num - 1].id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (finished) {
    const accuracy =
      totalGraded > 0 ? Math.round((correctGraded / totalGraded) * 100) : 100;
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border-2 border-slate-200 p-7 text-center shadow-lg animate-pop-in space-y-6">
          <div className="mx-auto h-24 w-24 rounded-full bg-amber-100 border-4 border-amber-300 flex items-center justify-center animate-float-slow">
            <Trophy className="w-12 h-12 text-amber-500" />
          </div>

          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              {lessonId ? "Lesson Complete" : "Practice Complete"}
            </p>
            <h1 className="text-3xl font-black text-slate-900">
              Maayo kaayo!
            </h1>
            <p className="text-sm font-semibold text-slate-500">
              You just powered through <strong>{title}</strong>.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-3">
              <p className="text-[11px] font-extrabold uppercase text-amber-700">
                XP
              </p>
              <p className="text-xl font-black text-amber-600">+{xpReward}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-3">
              <p className="text-[11px] font-extrabold uppercase text-emerald-700">
                Accuracy
              </p>
              <p className="text-xl font-black text-emerald-600">{accuracy}%</p>
            </div>
            <div className="rounded-2xl bg-sky-50 border-2 border-sky-200 p-3">
              <p className="text-[11px] font-extrabold uppercase text-sky-700">
                Words
              </p>
              <p className="text-xl font-black text-sky-600">
                {practicedWordIds.size || 5}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {nextLesson ? (
              <Link href={`/lesson/${nextLesson.id}`} className="block">
                <TactileButton fullWidth size="lg" variant="primary">
                  Next: {nextLesson.title}
                  <ArrowRight className="w-5 h-5" />
                </TactileButton>
              </Link>
            ) : null}
            <Link href={backHref} className="block">
              <TactileButton
                fullWidth
                size="md"
                variant={nextLesson ? "secondary" : "primary"}
              >
                {lessonId ? "Back to Learning Path" : "Done"}
              </TactileButton>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!current) return null;
  const wordMeta = WORDS_BY_ID[current.wordId];

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50">
      {/* Top Progress Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b-2 border-slate-200 px-4 h-16 flex items-center gap-3 pt-safe">
        <Link
          href={backHref}
          aria-label="Exit lesson"
          className="h-10 w-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 shrink-0"
        >
          <X className="w-6 h-6" />
        </Link>

        <div className="flex-1 h-4 rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <span className="text-xs font-extrabold text-slate-500 shrink-0 tabular-nums">
          {index + 1}/{queue.length}
        </span>
      </header>

      {/* Main Exercise Canvas */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 sm:py-10 flex flex-col justify-center">
        {/* INTRO CARD */}
        {current.type === "intro" && wordMeta ? (
          <div key={current.id} className="space-y-5 animate-pop-in">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-700 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> New Word #{wordMeta.rank}
            </div>

            <div className="rounded-3xl bg-white border-2 border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
                    {wordMeta.word}
                  </h1>
                  <p className="text-base font-extrabold text-sky-600 mt-1">
                    {wordMeta.phonetic}{" "}
                    <span className="text-xs uppercase text-slate-400 font-bold ml-1">
                      • {wordMeta.partOfSpeech}
                    </span>
                  </p>
                </div>
                <AudioButtons text={wordMeta.word} size="lg" />
              </div>

              <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 mb-0.5">
                  English Meaning
                </p>
                <p className="text-2xl font-black text-slate-900">
                  {wordMeta.translation}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border-2 border-slate-200 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">
                    Everyday Example
                  </p>
                  <p className="text-base font-extrabold text-slate-900">
                    {wordMeta.exampleBisaya}
                  </p>
                  <p className="text-sm font-semibold text-slate-500">
                    {wordMeta.exampleEnglish}
                  </p>
                </div>
                <AudioButtons
                  text={wordMeta.exampleBisaya}
                  size="sm"
                  showSlow={false}
                />
              </div>

              <div className="flex items-start gap-2.5 text-sm font-semibold text-slate-600 bg-amber-50/80 border border-amber-200 rounded-2xl p-3.5">
                <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <p>{wordMeta.tip}</p>
              </div>

              <div className="pt-1 border-t border-slate-100">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                  Try saying it (optional)
                </p>
                <VoiceRecorder
                  targetText={wordMeta.word}
                  compact
                  resetKey={current.id}
                  onRecorded={() => {
                    recordWordSpoken(wordMeta.id);
                    setPracticedWordIds((prev) => new Set(prev).add(wordMeta.id));
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* CHOICE EXERCISES */}
        {(current.type === "meaning-choice" ||
          current.type === "listen-choice" ||
          current.type === "reverse-choice") && (
          <div key={current.id} className="space-y-6 animate-pop-in">
            <div className="space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-sky-600">
                {current.type === "listen-choice"
                  ? "Listening Check"
                  : current.type === "meaning-choice"
                  ? "What does this mean?"
                  : "Pick the Bisaya word"}
              </p>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                {current.type === "listen-choice"
                  ? "Tap what you hear"
                  : current.prompt}
              </h1>
              {current.promptSubtext && current.type !== "listen-choice" ? (
                <p className="text-sm font-bold text-slate-500">
                  {current.promptSubtext}
                </p>
              ) : null}
            </div>

            {current.type === "listen-choice" ||
            current.type === "meaning-choice" ? (
              <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <AudioButtons
                    text={current.speakText}
                    size="lg"
                    label={
                      current.type === "listen-choice" ? "Play audio" : undefined
                    }
                  />
                </div>
                {current.type === "listen-choice" ? (
                  <p className="text-xs font-bold text-slate-400">
                    Listen closely, or tap Slow (turtle)
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {current.options.map((opt, i) => {
                const isSelected = selectedOption === opt.id;
                const isCorrectOpt = opt.id === current.correctOptionId;
                let style =
                  "bg-white border-slate-200 hover:bg-slate-50 text-slate-800";
                if (feedback) {
                  if (isCorrectOpt) {
                    style =
                      "bg-emerald-50 border-emerald-500 text-emerald-900";
                  } else if (isSelected && !feedback.correct) {
                    style = "bg-rose-50 border-rose-400 text-rose-800";
                  } else {
                    style = "bg-white border-slate-200 text-slate-400 opacity-60";
                  }
                } else if (isSelected) {
                  style = "bg-sky-50 border-sky-500 text-sky-900";
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      playTapSound(soundOn);
                      setSelectedOption(opt.id);
                      if (
                        current.type === "listen-choice" ||
                        current.type === "reverse-choice"
                      ) {
                        speech.speak(opt.label);
                      }
                    }}
                    className={`relative rounded-2xl border-2 border-b-4 px-4 py-4 text-left transition-all cursor-pointer active:translate-y-[2px] active:border-b-2 disabled:cursor-default ${style}`}
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 text-[11px] font-extrabold text-slate-400 mr-2.5">
                      {i + 1}
                    </span>
                    <span className="text-lg font-black">{opt.label}</span>
                    {opt.sublabel ? (
                      <span className="block text-xs font-bold text-slate-400 pl-8 mt-0.5">
                        {opt.sublabel}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PAIR MATCH */}
        {current.type === "pair-match" ? (
          <div key={current.id} className="space-y-6 animate-pop-in">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-violet-600">
                Match the Pairs
              </p>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                Tap the matching Bisaya & English words
              </h1>
            </div>

            <div
              className={`grid grid-cols-2 gap-3 ${
                wrongPairFlash ? "animate-gentle-shake" : ""
              }`}
            >
              <div className="space-y-2.5">
                {pairColumns.left.map((item) => {
                  const matched = matchedIds.has(item.wordId);
                  const selected = selectedBisaya === item.wordId;
                  return (
                    <button
                      key={`L-${item.wordId}`}
                      type="button"
                      disabled={matched}
                      onClick={() => {
                        speech.speak(item.bisaya);
                        setSelectedBisaya(item.wordId);
                        tryMatchPair(item.wordId, selectedEnglish);
                      }}
                      className={[
                        "w-full min-h-14 px-3 py-2.5 rounded-2xl border-2 border-b-4 font-black text-sm sm:text-base flex items-center justify-between gap-2 transition-all cursor-pointer",
                        matched
                          ? "bg-emerald-50 border-emerald-200 text-emerald-500 opacity-60 cursor-default"
                          : selected
                          ? "bg-sky-50 border-sky-500 text-sky-900"
                          : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50",
                      ].join(" ")}
                    >
                      <span className="truncate">{item.bisaya}</span>
                      <Volume2 className="w-4 h-4 shrink-0 opacity-60" />
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {pairColumns.right.map((item) => {
                  const matched = matchedIds.has(item.wordId);
                  const selected = selectedEnglish === item.wordId;
                  return (
                    <button
                      key={`R-${item.wordId}`}
                      type="button"
                      disabled={matched}
                      onClick={() => {
                        playTapSound(soundOn);
                        setSelectedEnglish(item.wordId);
                        tryMatchPair(selectedBisaya, item.wordId);
                      }}
                      className={[
                        "w-full min-h-14 px-3 py-2.5 rounded-2xl border-2 border-b-4 font-bold text-xs sm:text-sm text-left transition-all cursor-pointer leading-snug",
                        matched
                          ? "bg-emerald-50 border-emerald-200 text-emerald-500 opacity-60 cursor-default"
                          : selected
                          ? "bg-sky-50 border-sky-500 text-sky-900"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50",
                      ].join(" ")}
                    >
                      {item.english}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* SPEAKING & RECORDING */}
        {current.type === "speak" ? (
          <div key={current.id} className="space-y-5 animate-pop-in">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
                Speaking Practice
              </p>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                {current.isPhrase
                  ? "Listen and repeat the phrase"
                  : "Listen and say it aloud"}
              </h1>
            </div>

            <div className="rounded-3xl bg-white border-2 border-slate-200 p-6 text-center space-y-3">
              <p
                className={`${
                  current.isPhrase
                    ? "text-2xl sm:text-3xl"
                    : "text-3xl sm:text-4xl"
                } font-black text-slate-900`}
              >
                {current.targetText}
              </p>
              <p className="text-sm font-extrabold text-sky-600">
                {current.phonetic}
              </p>
              <p className="text-sm font-semibold text-slate-500">
                &ldquo;{current.translation}&rdquo;
              </p>
              <div className="pt-2 flex justify-center">
                <AudioButtons text={current.targetText} size="md" label="Listen" />
              </div>
            </div>

            <VoiceRecorder
              targetText={current.targetText}
              resetKey={current.id}
              onRecorded={() => {
                setHasRecordedCurrent(true);
                recordWordSpoken(current.wordId);
                setPracticedWordIds((prev) => new Set(prev).add(current.wordId));
                playCorrectSound(soundOn);
              }}
            />
          </div>
        ) : null}
      </main>

      {/* Bottom Sticky Action & Feedback Drawer */}
      <footer
        className={[
          "sticky bottom-0 z-20 border-t-2 px-4 pt-4 pb-safe transition-colors",
          feedback
            ? feedback.correct
              ? "bg-emerald-50 border-emerald-200"
              : "bg-amber-50 border-amber-200"
            : "bg-white border-slate-200",
        ].join(" ")}
      >
        <div className="max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {feedback ? (
            <div className="flex items-start gap-3">
              <div
                className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                  feedback.correct
                    ? "bg-emerald-500 text-white"
                    : "bg-amber-400 text-amber-950"
                }`}
              >
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p
                  className={`font-black text-base ${
                    feedback.correct ? "text-emerald-800" : "text-amber-900"
                  }`}
                >
                  {feedback.message}
                </p>
                {feedback.detail ? (
                  <p
                    className={`text-sm font-semibold ${
                      feedback.correct ? "text-emerald-700" : "text-amber-800"
                    }`}
                  >
                    {feedback.detail}
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="hidden sm:block text-xs font-bold text-slate-400">
              {current.type === "speak"
                ? "Record yourself to compare, or skip if you're in a quiet space."
                : "No hearts limit — take your time and learn gently."}
            </p>
          )}

          <div className="flex items-center gap-2.5 sm:ml-auto w-full sm:w-auto">
            {current.type === "intro" ? (
              <TactileButton
                onClick={() => {
                  setPracticedWordIds((prev) =>
                    new Set(prev).add(current.wordId)
                  );
                  advance();
                }}
                size="lg"
                variant="primary"
                className="w-full sm:w-auto sm:min-w-44"
              >
                Got it! Continue
              </TactileButton>
            ) : current.type === "speak" ? (
              <>
                {!hasRecordedCurrent ? (
                  <TactileButton
                    onClick={advance}
                    size="md"
                    variant="secondary"
                    className="flex-1 sm:flex-none"
                  >
                    Skip for now
                  </TactileButton>
                ) : null}
                <TactileButton
                  onClick={advance}
                  size="lg"
                  variant={hasRecordedCurrent ? "primary" : "sky"}
                  className="flex-1 sm:flex-none sm:min-w-44"
                >
                  {hasRecordedCurrent ? "Nice! Continue" : "Continue"}
                </TactileButton>
              </>
            ) : current.type === "pair-match" ? (
              feedback ? (
                <TactileButton
                  onClick={advance}
                  size="lg"
                  variant="primary"
                  className="w-full sm:w-auto sm:min-w-44"
                >
                  Continue
                </TactileButton>
              ) : (
                <p className="text-xs font-extrabold text-slate-500 text-center w-full sm:w-auto py-2">
                  {matchedIds.size} / {(current as PairMatchExercise).pairs.length}{" "}
                  matched
                </p>
              )
            ) : feedback ? (
              <TactileButton
                onClick={advance}
                size="lg"
                variant={feedback.correct ? "primary" : "amber"}
                className="w-full sm:w-auto sm:min-w-44"
              >
                Continue
              </TactileButton>
            ) : (
              <TactileButton
                onClick={() => handleCheckChoice(current as ChoiceExercise)}
                disabled={!selectedOption}
                size="lg"
                variant="primary"
                className="w-full sm:w-auto sm:min-w-44"
              >
                Check
              </TactileButton>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
