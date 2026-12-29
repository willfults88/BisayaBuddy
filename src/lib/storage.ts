import { createGuestUser } from "@/lib/auth";
import { getLocalDateKey } from "@/lib/date";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AuthUser,
  UserProgress,
  VoiceSettings,
  WordMastery,
} from "@/types/curriculum";

const STORAGE_KEY = "bisayabuddy.progress.v1";

interface CloudProgressRow {
  user_id: string;
  xp: number;
  streak: number;
  longest_streak: number;
  last_active_date: string | null;
  daily_xp: number;
  daily_xp_date: string | null;
  daily_goal_xp: number;
  completed_lessons: UserProgress["completedLessons"] | null;
  word_mastery: UserProgress["wordMastery"] | null;
  voice_settings: Partial<VoiceSettings> | null;
  display_name: string | null;
}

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
      rate: 1.0,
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

/**
 * Safely merges local guest progress with a user's Supabase cloud progress
 * so signing in on a new or existing device never discards progress.
 */
export function mergeProgress(
  local: UserProgress,
  cloud: UserProgress | null,
  authUser: AuthUser
): UserProgress {
  const today = getLocalDateKey();
  if (!cloud) {
    return {
      ...local,
      user: authUser,
      dailyXp: local.dailyXpDate === today ? local.dailyXp : 0,
      dailyXpDate: today,
    };
  }

  const completedLessons: UserProgress["completedLessons"] = {
    ...cloud.completedLessons,
  };
  for (const [id, loc] of Object.entries(local.completedLessons)) {
    const cld = completedLessons[id];
    if (!cld) {
      completedLessons[id] = loc;
    } else {
      completedLessons[id] = {
        completedAt:
          loc.completedAt > cld.completedAt ? loc.completedAt : cld.completedAt,
        bestAccuracy: Math.max(loc.bestAccuracy, cld.bestAccuracy),
        timesCompleted: Math.max(loc.timesCompleted, cld.timesCompleted),
      };
    }
  }

  const wordMastery: UserProgress["wordMastery"] = { ...cloud.wordMastery };
  for (const [id, loc] of Object.entries(local.wordMastery)) {
    const cld = wordMastery[id];
    if (!cld) {
      wordMastery[id] = loc;
    } else {
      const correctCount = Math.max(loc.correctCount, cld.correctCount);
      const attemptCount = Math.max(loc.attemptCount, cld.attemptCount);
      const spokenCount = Math.max(loc.spokenCount, cld.spokenCount);
      wordMastery[id] = {
        wordId: id,
        correctCount,
        attemptCount,
        spokenCount,
        lastPracticedAt:
          loc.lastPracticedAt > cld.lastPracticedAt
            ? loc.lastPracticedAt
            : cld.lastPracticedAt,
        level: computeMasteryLevel(correctCount, spokenCount),
      };
    }
  }

  const localDate = local.lastActiveDate ?? "";
  const cloudDate = cloud.lastActiveDate ?? "";
  const lastActiveDate =
    localDate > cloudDate ? local.lastActiveDate : cloud.lastActiveDate;
  const streak =
    localDate > cloudDate
      ? local.streak
      : cloudDate > localDate
      ? cloud.streak
      : Math.max(local.streak, cloud.streak);

  const localDailyToday = local.dailyXpDate === today ? local.dailyXp : 0;
  const cloudDailyToday = cloud.dailyXpDate === today ? cloud.dailyXp : 0;

  return {
    ...cloud,
    user: authUser,
    xp: Math.max(local.xp, cloud.xp),
    streak,
    longestStreak: Math.max(local.longestStreak, cloud.longestStreak),
    lastActiveDate,
    dailyXp: Math.max(localDailyToday, cloudDailyToday),
    dailyXpDate: today,
    dailyGoalXp: cloud.dailyGoalXp || local.dailyGoalXp || 40,
    completedLessons,
    wordMastery,
    voiceSettings: {
      ...local.voiceSettings,
      ...cloud.voiceSettings,
    },
  };
}

export async function loadCloudProgress(
  authUser: AuthUser
): Promise<{ data: UserProgress | null; error: string | null }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || authUser.provider !== "google") {
    return { data: null, error: null };
  }

  const { data, error } = await supabase
    .from("user_progress")
    .select("*")
    .eq("user_id", authUser.id)
    .maybeSingle<CloudProgressRow>();

  if (error) {
    return { data: null, error: error.message };
  }
  if (!data) {
    return { data: null, error: null };
  }

  const base = createInitialProgress();
  const today = getLocalDateKey();

  return {
    data: {
      ...base,
      user: {
        ...authUser,
        name: data.display_name || authUser.name,
      },
      xp: data.xp ?? 0,
      streak: data.streak ?? 0,
      longestStreak: data.longest_streak ?? 0,
      lastActiveDate: data.last_active_date ?? null,
      dailyXp: data.daily_xp_date === today ? data.daily_xp ?? 0 : 0,
      dailyXpDate: today,
      dailyGoalXp: data.daily_goal_xp ?? 40,
      completedLessons: data.completed_lessons ?? {},
      wordMastery: data.word_mastery ?? {},
      voiceSettings: {
        ...base.voiceSettings,
        ...(data.voice_settings ?? {}),
      },
    },
    error: null,
  };
}

export async function saveCloudProgress(
  progress: UserProgress
): Promise<{ error: string | null }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || progress.user.provider !== "google") {
    return { error: null };
  }

  const payload = {
    user_id: progress.user.id,
    xp: progress.xp,
    streak: progress.streak,
    longest_streak: progress.longestStreak,
    last_active_date: progress.lastActiveDate,
    daily_xp: progress.dailyXp,
    daily_xp_date: progress.dailyXpDate,
    daily_goal_xp: progress.dailyGoalXp,
    completed_lessons: progress.completedLessons,
    word_mastery: progress.wordMastery,
    voice_settings: progress.voiceSettings,
    display_name: progress.user.name,
  };

  const { error } = await supabase
    .from("user_progress")
    .upsert(payload, { onConflict: "user_id" });

  return { error: error ? error.message : null };
}

export async function deleteCloudProgress(
  userId: string
): Promise<{ error: string | null }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { error: null };
  const { error } = await supabase
    .from("user_progress")
    .delete()
    .eq("user_id", userId);
  return { error: error ? error.message : null };
}
