export type PartOfSpeech =
  | "greeting"
  | "expression"
  | "pronoun"
  | "noun"
  | "verb"
  | "adjective"
  | "question"
  | "time"
  | "connector";

export interface VocabWord {
  id: string;
  rank: number; // 1..500 frequency rank
  word: string; // Cebuano / Bisaya word
  translation: string; // Primary English meaning
  alternates?: string[]; // Acceptable short meanings
  phonetic: string; // Easy English syllable guide
  partOfSpeech: PartOfSpeech;
  unitId: string;
  lessonId: string;
  exampleBisaya: string;
  exampleEnglish: string;
  tip: string; // Cultural or grammar hint
}

export interface LessonMeta {
  id: string;
  unitId: string;
  order: number; // Global order 1..10
  title: string;
  subtitle: string;
  wordIds: string[];
  xpReward: number;
  icon: "wave" | "sun" | "users" | "heart" | "utensils" | "sparkles" | "help" | "star" | "home" | "clock";
}

export interface UnitMeta {
  id: string;
  number: number;
  title: string;
  description: string;
  color: "emerald" | "sky" | "amber" | "violet" | "rose";
  rangeLabel: string; // e.g., "Words 1–10"
  lessons: LessonMeta[];
  guidebookNote: string;
}

export interface RoadmapUnit {
  number: number;
  title: string;
  rangeLabel: string;
  topics: string;
}

export type ExerciseType =
  | "intro"
  | "listen-choice"
  | "meaning-choice"
  | "reverse-choice"
  | "speak"
  | "pair-match";

export interface ExerciseBase {
  id: string;
  type: ExerciseType;
  wordId: string;
}

export interface IntroExercise extends ExerciseBase {
  type: "intro";
}

export interface ChoiceExercise extends ExerciseBase {
  type: "listen-choice" | "meaning-choice" | "reverse-choice";
  prompt: string;
  promptSubtext?: string;
  speakText: string;
  options: { id: string; label: string; sublabel?: string }[];
  correctOptionId: string;
}

export interface SpeakExercise extends ExerciseBase {
  type: "speak";
  targetText: string;
  translation: string;
  phonetic: string;
  isPhrase?: boolean;
}

export interface PairMatchExercise extends ExerciseBase {
  type: "pair-match";
  pairs: { wordId: string; bisaya: string; english: string }[];
}

export type LessonExercise =
  | IntroExercise
  | ChoiceExercise
  | SpeakExercise
  | PairMatchExercise;

export interface WordMastery {
  wordId: string;
  correctCount: number;
  attemptCount: number;
  spokenCount: number;
  lastPracticedAt: string; // ISO
  level: 0 | 1 | 2 | 3; // 0 new, 1 learning, 2 familiar, 3 mastered
}

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  provider: "guest" | "google";
}

export interface VoiceSettings {
  preferredVoiceURI: string | null;
  rate: number; // default 0.95
  soundEffects: boolean;
}

export interface UserProgress {
  user: AuthUser;
  xp: number;
  streak: number;
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD local
  dailyXp: number;
  dailyXpDate: string; // YYYY-MM-DD local
  dailyGoalXp: number;
  completedLessons: Record<
    string,
    { completedAt: string; bestAccuracy: number; timesCompleted: number }
  >;
  wordMastery: Record<string, WordMastery>;
  voiceSettings: VoiceSettings;
  onboardingDismissed: boolean;
}
