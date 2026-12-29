"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AUTH_CONFIG,
  createGuestUser,
  mapSupabaseUser,
  signInWithGoogle as startGoogleOAuth,
  signOutFromGoogle,
} from "@/lib/auth";
import { computeNextStreak, effectiveStreak, getLocalDateKey } from "@/lib/date";
import {
  clearProgress,
  createInitialProgress,
  deleteCloudProgress,
  loadCloudProgress,
  loadProgress,
  mergeProgress,
  saveCloudProgress,
  saveProgress,
  updateWordMasteryRecord,
} from "@/lib/storage";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useSpeech } from "@/hooks/useSpeech";
import type { UserProgress, VoiceSettings } from "@/types/curriculum";

export type SyncStatus =
  | "guest"
  | "syncing"
  | "synced"
  | "error"
  | "not-configured";

interface AppContextValue {
  progress: UserProgress;
  hydrated: boolean;
  displayStreak: number;
  isSupabaseConfigured: boolean;
  syncStatus: SyncStatus;
  authError: string | null;
  signInModalOpen: boolean;
  openSignInModal: () => void;
  closeSignInModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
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
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    AUTH_CONFIG.providerConfigured ? "guest" : "not-configured"
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const cloudSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydratedRef = useRef(false);

  const scheduleCloudSave = useCallback((next: UserProgress) => {
    if (next.user.provider !== "google" || !AUTH_CONFIG.providerConfigured) {
      return;
    }
    if (cloudSyncTimerRef.current) {
      clearTimeout(cloudSyncTimerRef.current);
    }
    setSyncStatus("syncing");
    cloudSyncTimerRef.current = setTimeout(async () => {
      const { error } = await saveCloudProgress(next);
      if (error) {
        setSyncStatus("error");
      } else {
        setSyncStatus("synced");
      }
    }, 600);
  }, []);

  // Load local progress first, then check Supabase session and merge cloud state
  useEffect(() => {
    const localInitial = loadProgress();
    setProgress(localInitial);
    setHydrated(true);
    hydratedRef.current = true;

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.get("authError") === "signin_failed") {
        setAuthError("Google sign-in couldn't be completed. Please try again.");
        setSignInModalOpen(true);
        url.searchParams.delete("authError");
        window.history.replaceState({}, "", url.toString());
      }
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setSyncStatus("not-configured");
      return;
    }

    let cancelled = false;

    const syncSessionUser = async (
      supabaseUser: Parameters<typeof mapSupabaseUser>[0] | null
    ) => {
      if (cancelled) return;
      if (!supabaseUser) {
        setSyncStatus("guest");
        setProgress((prev) => {
          if (prev.user.provider !== "google") return prev;
          const downgraded: UserProgress = {
            ...prev,
            user: createGuestUser(prev.user.name),
          };
          saveProgress(downgraded);
          return downgraded;
        });
        return;
      }

      setSyncStatus("syncing");
      setAuthError(null);
      const authUser = mapSupabaseUser(supabaseUser);
      const localLatest = loadProgress();
      const { data: cloudData, error } = await loadCloudProgress(authUser);
      if (cancelled) return;

      if (error) {
        setSyncStatus("error");
        setAuthError(error);
        const fallback = { ...localLatest, user: authUser };
        saveProgress(fallback);
        setProgress(fallback);
        return;
      }

      const merged = mergeProgress(localLatest, cloudData, authUser);
      saveProgress(merged);
      setProgress(merged);

      // Push merged state back so guest progress migrates cleanly on first sign-in
      const { error: saveErr } = await saveCloudProgress(merged);
      if (!cancelled) {
        setSyncStatus(saveErr ? "error" : "synced");
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      syncSessionUser(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSessionUser(session?.user ?? null);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      if (cloudSyncTimerRef.current) {
        clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, []);

  const persist = useCallback(
    (updater: (prev: UserProgress) => UserProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        if (hydratedRef.current) {
          scheduleCloudSave(next);
        }
        return next;
      });
    },
    [scheduleCloudSave]
  );

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const { error } = await startGoogleOAuth(
      typeof window !== "undefined" ? window.location.pathname : "/"
    );
    if (error) {
      setAuthError(error);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (cloudSyncTimerRef.current) {
      clearTimeout(cloudSyncTimerRef.current);
    }
    const { error } = await signOutFromGoogle();
    if (error) {
      setAuthError(error);
      return;
    }
    setAuthError(null);
    setSyncStatus(AUTH_CONFIG.providerConfigured ? "guest" : "not-configured");
    setProgress((prev) => {
      const next: UserProgress = {
        ...prev,
        user: createGuestUser("Bisaya Learner"),
      };
      saveProgress(next);
      return next;
    });
  }, []);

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
    if (progress.user.provider === "google") {
      deleteCloudProgress(progress.user.id).catch(() => {});
    }
    const fresh = clearProgress();
    const next =
      progress.user.provider === "google"
        ? { ...fresh, user: progress.user }
        : fresh;
    saveProgress(next);
    setProgress(next);
  }, [progress.user]);

  const displayStreak = hydrated
    ? effectiveStreak(progress.streak, progress.lastActiveDate)
    : 0;

  const value = useMemo<AppContextValue>(
    () => ({
      progress,
      hydrated,
      displayStreak,
      isSupabaseConfigured: AUTH_CONFIG.providerConfigured,
      syncStatus,
      authError,
      signInModalOpen,
      openSignInModal: () => setSignInModalOpen(true),
      closeSignInModal: () => setSignInModalOpen(false),
      signInWithGoogle,
      signOut,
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
      syncStatus,
      authError,
      signInModalOpen,
      signInWithGoogle,
      signOut,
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
