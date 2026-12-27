"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { computeNextStreak, effectiveStreak, getLocalDateKey } from "@/lib/date";
import {
  clearProgress,
  createInitialProgress,
  loadProgress,
  saveProgress,
  updateWordMasteryRecord,
} from "@/lib/storage";
import { useSpeech } from "@/hooks/useSpeech";
import type { UserProgress, VoiceSettings } from "@/types/curriculum";

interface AppContextValue {
  progress: UserProgress;
  hydrated: boolean;
  displayStreak: number;
  signInModalOpen: boolean;
  openSignInModal: () => void;
  closeSignInModal: () => void;
  recordWordAttempt: (wordId: string, correct: boolean) => void;
  recordWordSpoken: (wordId: string) => void;
  completeLesson: (
    lessonId: string,
    xpEarned: number,
    accuracy: number
  ) => void;
  awardPracticeXp: (xpEarned: number) => void;
  updateProfileName: (name: string) => void;
  updateDailyGoal: (goalXp: number) => void;
  updateVoiceSettings: (patch: Partial<VoiceSettings>) => void;
  dismissOnboarding: () => void;
  resetAllProgress: () => void;
  speech: ReturnType<typeof useSpeech>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<UserProgress>(() =>
    createInitialProgress()
  );
  const [hydrated, setHydrated] = useState(false);
  const [signInModalOpen, setSignInModalOpen] = useState(false);

  useEffect(() => {
    setProgress(loadProgress());
    setHydrated(true);
  }, []);

  const persist = useCallback(
    (updater: (prev: UserProgress) => UserProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        return next;
      });
    },
    []
  );

  const speech = useSpeech({
    preferredVoiceURI: progress.voiceSettings.preferredVoiceURI,
    defaultRate: progress.voiceSettings.rate,
  });

  const recordWordAttempt = useCallback(
    (wordId: string, correct: boolean) => {
      persist((prev) => ({
        ...prev,
        wordMastery: {
          ...prev.wordMastery,
          [wordId]: updateWordMasteryRecord(
            prev.wordMastery[wordId],
            wordId,
            { correct }
          ),
        },
      }));
    },
    [persist]
  );

  const recordWordSpoken = useCallback(
    (wordId: string) => {
      persist((prev) => ({
        ...prev,
        wordMastery: {
          ...prev.wordMastery,
          [wordId]: updateWordMasteryRecord(
            prev.wordMastery[wordId],
            wordId,
            { spoken: true }
          ),
        },
      }));
    },
    [persist]
  );

  const applyXpAndStreak = (prev: UserProgress, xpEarned: number) => {
    const today = getLocalDateKey();
    const nextStreak = computeNextStreak(prev.streak, prev.lastActiveDate, today);
    const nextDailyXp =
      prev.dailyXpDate === today ? prev.dailyXp + xpEarned : xpEarned;

    return {
      xp: prev.xp + xpEarned,
      streak: nextStreak,
      longestStreak: Math.max(prev.longestStreak, nextStreak),
      lastActiveDate: today,
      dailyXp: nextDailyXp,
      dailyXpDate: today,
    };
  };

  const completeLesson = useCallback(
    (lessonId: string, xpEarned: number, accuracy: number) => {
      persist((prev) => {
        const existing = prev.completedLessons[lessonId];
        return {
          ...prev,
          ...applyXpAndStreak(prev, xpEarned),
          completedLessons: {
            ...prev.completedLessons,
            [lessonId]: {
              completedAt: new Date().toISOString(),
              bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, accuracy),
              timesCompleted: (existing?.timesCompleted ?? 0) + 1,
            },
          },
        };
      });
    },
    [persist]
  );

  const awardPracticeXp = useCallback(
    (xpEarned: number) => {
      persist((prev) => ({
        ...prev,
        ...applyXpAndStreak(prev, xpEarned),
      }));
    },
    [persist]
  );

  const updateProfileName = useCallback(
    (name: string) => {
      const cleaned = name.trim() || "Bisaya Learner";
      persist((prev) => ({
        ...prev,
        user: { ...prev.user, name: cleaned },
      }));
    },
    [persist]
  );

  const updateDailyGoal = useCallback(
    (goalXp: number) => {
      persist((prev) => ({
        ...prev,
        dailyGoalXp: goalXp,
      }));
    },
    [persist]
  );

  const updateVoiceSettings = useCallback(
    (patch: Partial<VoiceSettings>) => {
      persist((prev) => ({
        ...prev,
        voiceSettings: { ...prev.voiceSettings, ...patch },
      }));
    },
    [persist]
  );

  const dismissOnboarding = useCallback(() => {
    persist((prev) => ({ ...prev, onboardingDismissed: true }));
  }, [persist]);

  const resetAllProgress = useCallback(() => {
    const fresh = clearProgress();
    setProgress(fresh);
  }, []);

  const displayStreak = hydrated
    ? effectiveStreak(progress.streak, progress.lastActiveDate)
    : 0;

  const value = useMemo<AppContextValue>(
    () => ({
      progress,
      hydrated,
      displayStreak,
      signInModalOpen,
      openSignInModal: () => setSignInModalOpen(true),
      closeSignInModal: () => setSignInModalOpen(false),
      recordWordAttempt,
      recordWordSpoken,
      completeLesson,
      awardPracticeXp,
      updateProfileName,
      updateDailyGoal,
      updateVoiceSettings,
      dismissOnboarding,
      resetAllProgress,
      speech,
    }),
    [
      progress,
      hydrated,
      displayStreak,
      signInModalOpen,
      recordWordAttempt,
      recordWordSpoken,
      completeLesson,
      awardPracticeXp,
      updateProfileName,
      updateDailyGoal,
      updateVoiceSettings,
      dismissOnboarding,
      resetAllProgress,
      speech,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
