import { createGuestUser } from "@/lib/auth";
import { getLocalDateKey } from "@/lib/date";
import type { UserProgress, WordMastery } from "@/types/curriculum";

const STORAGE_KEY = "bisayabuddy.progress.v1";

/**
 * Progress persistence adapter.
 * Swapping from localStorage to Supabase/Postgres later only requires
 * implementing load() and save() against your authenticated user record.
 */
export function createInitialProgress(): UserProgress {
  const today = getLocalDateKey();
  return {
    user: createGuestUser(),
    xp: 0,
    streak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    dailyXp: 0,
    dailyXpDate: today,
    dailyGoalXp: 40,
    completedLessons: {},
    wordMastery: {},
    voiceSettings: {
      preferredVoiceURI: null,
      rate: 0.95,
      soundEffects: true,
    },
    onboardingDismissed: false,
  };
}

export function loadProgress(): UserProgress {
  if (typeof window === "undefined") {
    return createInitialProgress();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const base = createInitialProgress();
    const today = getLocalDateKey();

    return {
      ...base,
      ...parsed,
      user: { ...base.user, ...(parsed.user ?? {}) },
      voiceSettings: {
        ...base.voiceSettings,
        ...(parsed.voiceSettings ?? {}),
      },
      completedLessons: parsed.completedLessons ?? {},
      wordMastery: parsed.wordMastery ?? {},
      // Reset daily XP counter automatically on a new day
      dailyXp: parsed.dailyXpDate === today ? parsed.dailyXp ?? 0 : 0,
      dailyXpDate: today,
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage quota full or unavailable in restricted browser mode
  }
}

export function clearProgress(): UserProgress {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return createInitialProgress();
}

export function computeMasteryLevel(
  correctCount: number,
  spokenCount: number
): 0 | 1 | 2 | 3 {
  const score = correctCount + spokenCount;
  if (score >= 5) return 3;
  if (score >= 3) return 2;
  if (score >= 1) return 1;
  return 0;
}

export function updateWordMasteryRecord(
  current: WordMastery | undefined,
  wordId: string,
  outcome: { correct?: boolean; spoken?: boolean }
): WordMastery {
  const prev: WordMastery = current ?? {
    wordId,
    correctCount: 0,
    attemptCount: 0,
    spokenCount: 0,
    lastPracticedAt: new Date().toISOString(),
    level: 0,
  };
  const attemptCount =
    outcome.correct !== undefined ? prev.attemptCount + 1 : prev.attemptCount;
  const correctCount =
    outcome.correct === true ? prev.correctCount + 1 : prev.correctCount;
  const spokenCount = outcome.spoken ? prev.spokenCount + 1 : prev.spokenCount;

  return {
    wordId,
    attemptCount,
    correctCount,
    spokenCount,
    lastPracticedAt: new Date().toISOString(),
    level: computeMasteryLevel(correctCount, spokenCount),
  };
}
