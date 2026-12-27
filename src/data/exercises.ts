import { WORDS, WORDS_BY_ID } from "@/data/curriculum";
import type {
  ChoiceExercise,
  LessonExercise,
  LessonMeta,
  VocabWord,
} from "@/types/curriculum";

function seededShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rand = () => {
    hash += 0x6d2b79f5;
    let t = hash;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getDistractors(
  target: VocabWord,
  pool: VocabWord[],
  count: number,
  seed: string
): VocabWord[] {
  const sameUnit = pool.filter(
    (w) => w.id !== target.id && w.unitId === target.unitId
  );
  const samePos = pool.filter(
    (w) =>
      w.id !== target.id &&
      w.unitId !== target.unitId &&
      w.partOfSpeech === target.partOfSpeech
  );
  const rest = pool.filter(
    (w) =>
      w.id !== target.id &&
      w.unitId !== target.unitId &&
      w.partOfSpeech !== target.partOfSpeech
  );

  const ordered = [
    ...seededShuffle(sameUnit, seed + "-u"),
    ...seededShuffle(samePos, seed + "-p"),
    ...seededShuffle(rest, seed + "-r"),
  ];
  return ordered.slice(0, count);
}

function makeMeaningChoice(
  word: VocabWord,
  pool: VocabWord[],
  seed: string
): ChoiceExercise {
  const distractors = getDistractors(word, pool, 3, seed);
  const options = seededShuffle(
    [word, ...distractors].map((w) => ({
      id: w.id,
      label: w.translation,
    })),
    seed + "-opt"
  );
  return {
    id: `meaning-${word.id}-${seed}`,
    type: "meaning-choice",
    wordId: word.id,
    prompt: word.word,
    promptSubtext: word.phonetic,
    speakText: word.word,
    options,
    correctOptionId: word.id,
  };
}

function makeListenChoice(
  word: VocabWord,
  pool: VocabWord[],
  seed: string
): ChoiceExercise {
  const distractors = getDistractors(word, pool, 3, seed);
  const options = seededShuffle(
    [word, ...distractors].map((w) => ({
      id: w.id,
      label: w.word,
      sublabel: w.phonetic,
    })),
    seed + "-opt"
  );
  return {
    id: `listen-${word.id}-${seed}`,
    type: "listen-choice",
    wordId: word.id,
    prompt: "Tap what you hear",
    promptSubtext: `Meaning: "${word.translation}"`,
    speakText: word.word,
    options,
    correctOptionId: word.id,
  };
}

function makeReverseChoice(
  word: VocabWord,
  pool: VocabWord[],
  seed: string
): ChoiceExercise {
  const distractors = getDistractors(word, pool, 3, seed);
  const options = seededShuffle(
    [word, ...distractors].map((w) => ({
      id: w.id,
      label: w.word,
      sublabel: w.phonetic,
    })),
    seed + "-opt"
  );
  return {
    id: `reverse-${word.id}-${seed}`,
    type: "reverse-choice",
    wordId: word.id,
    prompt: word.translation,
    promptSubtext: "Choose the Bisaya word",
    speakText: word.word,
    options,
    correctOptionId: word.id,
  };
}

export function buildLessonExercises(lesson: LessonMeta): LessonExercise[] {
  const lessonWords = lesson.wordIds
    .map((id) => WORDS_BY_ID[id])
    .filter((w): w is VocabWord => Boolean(w));

  // Build distractor pool from words learned up to this lesson plus lesson words
  const maxRank = Math.max(...lessonWords.map((w) => w.rank));
  const pool = WORDS.filter((w) => w.rank <= Math.max(maxRank + 5, 15));

  const exercises: LessonExercise[] = [];

  // Phase 1: Introduce first 3 words + quick recognition
  lessonWords.slice(0, 3).forEach((w) => {
    exercises.push({
      id: `intro-${w.id}`,
      type: "intro",
      wordId: w.id,
    });
  });

  if (lessonWords[0]) {
    exercises.push(makeMeaningChoice(lessonWords[0], pool, `${lesson.id}-1`));
  }
  if (lessonWords[1]) {
    exercises.push(makeListenChoice(lessonWords[1], pool, `${lesson.id}-2`));
  }
  if (lessonWords[2]) {
    exercises.push(makeReverseChoice(lessonWords[2], pool, `${lesson.id}-3`));
  }

  // Phase 2: Introduce remaining 2 words + practice
  lessonWords.slice(3).forEach((w) => {
    exercises.push({
      id: `intro-${w.id}`,
      type: "intro",
      wordId: w.id,
    });
  });

  if (lessonWords[3]) {
    exercises.push(makeMeaningChoice(lessonWords[3], pool, `${lesson.id}-4`));
  }
  if (lessonWords[4]) {
    exercises.push(makeReverseChoice(lessonWords[4], pool, `${lesson.id}-5`));
  }

  // Phase 3: Fun pair match across all 5 words
  exercises.push({
    id: `match-${lesson.id}`,
    type: "pair-match",
    wordId: lessonWords[0]?.id ?? "",
    pairs: lessonWords.map((w) => ({
      wordId: w.id,
      bisaya: w.word,
      english: w.translation,
    })),
  });

  // Phase 4: Speaking practice (2 key words + 1 real sentence)
  if (lessonWords[0]) {
    exercises.push({
      id: `speak-${lessonWords[0].id}`,
      type: "speak",
      wordId: lessonWords[0].id,
      targetText: lessonWords[0].word,
      translation: lessonWords[0].translation,
      phonetic: lessonWords[0].phonetic,
    });
  }
  if (lessonWords[3]) {
    exercises.push({
      id: `speak-${lessonWords[3].id}`,
      type: "speak",
      wordId: lessonWords[3].id,
      targetText: lessonWords[3].word,
      translation: lessonWords[3].translation,
      phonetic: lessonWords[3].phonetic,
    });
  }
  if (lessonWords[4]) {
    exercises.push({
      id: `speak-phrase-${lessonWords[4].id}`,
      type: "speak",
      wordId: lessonWords[4].id,
      targetText: lessonWords[4].exampleBisaya,
      translation: lessonWords[4].exampleEnglish,
      phonetic: "Try saying the full phrase naturally!",
      isPhrase: true,
    });
  }

  // Final quick check to reinforce
  if (lessonWords[1]) {
    exercises.push(makeReverseChoice(lessonWords[1], pool, `${lesson.id}-final`));
  }

  return exercises;
}

export function buildPracticeExercises(
  words: VocabWord[],
  mode: "mixed" | "listening" | "speaking",
  seed: string
): LessonExercise[] {
  const chosen = seededShuffle(words, seed).slice(0, mode === "speaking" ? 6 : 8);
  const pool = WORDS;

  if (mode === "speaking") {
    return chosen.map((w, idx) => ({
      id: `practice-speak-${w.id}-${idx}`,
      type: "speak",
      wordId: w.id,
      targetText: idx % 3 === 2 ? w.exampleBisaya : w.word,
      translation: idx % 3 === 2 ? w.exampleEnglish : w.translation,
      phonetic: idx % 3 === 2 ? "Say the everyday phrase aloud" : w.phonetic,
      isPhrase: idx % 3 === 2,
    }));
  }

  if (mode === "listening") {
    return chosen.map((w, idx) =>
      makeListenChoice(w, pool, `${seed}-listen-${idx}`)
    );
  }

  const exercises: LessonExercise[] = [];
  chosen.forEach((w, idx) => {
    const slot = idx % 4;
    if (slot === 0) exercises.push(makeMeaningChoice(w, pool, `${seed}-${idx}`));
    else if (slot === 1)
      exercises.push(makeListenChoice(w, pool, `${seed}-${idx}`));
    else if (slot === 2)
      exercises.push(makeReverseChoice(w, pool, `${seed}-${idx}`));
    else
      exercises.push({
        id: `practice-speak-${w.id}-${idx}`,
        type: "speak",
        wordId: w.id,
        targetText: w.word,
        translation: w.translation,
        phonetic: w.phonetic,
      });
  });

  if (chosen.length >= 4) {
    exercises.splice(3, 0, {
      id: `practice-match-${seed}`,
      type: "pair-match",
      wordId: chosen[0].id,
      pairs: chosen.slice(0, 5).map((w) => ({
        wordId: w.id,
        bisaya: w.word,
        english: w.translation,
      })),
    });
  }

  return exercises;
}
