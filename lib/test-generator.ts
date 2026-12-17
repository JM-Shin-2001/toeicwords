import { WordItem } from "@/lib/word-queries";

export interface TestOption {
  id: string;
  meaning: string;
}

export interface GeneratedQuestion {
  wordId: number;
  word: string;
  options: TestOption[];
  correctOptionId: string;
}

export function normalizeMeaning(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateTestQuestions(
  dayWords: WordItem[],
  poolWords: WordItem[],
  requestedCount: number
): GeneratedQuestion[] {
  const validDayWords = dayWords.filter(
    (w) => normalizeMeaning(w.meaning).length > 0 && w.word.trim().length > 0
  );
  const shuffledTargets = shuffleArray(validDayWords);

  const dayMeanings = Array.from(
    new Set(
      validDayWords.map((w) => normalizeMeaning(w.meaning)).filter(Boolean)
    )
  );
  const poolMeanings = Array.from(
    new Set(
      poolWords
        .map((w) => normalizeMeaning(w.meaning))
        .filter((m) => m.length > 0)
    )
  );

  const questions: GeneratedQuestion[] = [];

  for (const target of shuffledTargets) {
    if (questions.length >= requestedCount) {
      break;
    }

    const correctMeaning = normalizeMeaning(target.meaning);
    const distractors: string[] = [];
    const used = new Set<string>([correctMeaning]);

    for (const m of shuffleArray(dayMeanings)) {
      if (distractors.length >= 3) break;
      if (!used.has(m)) {
        used.add(m);
        distractors.push(m);
      }
    }

    if (distractors.length < 3) {
      for (const m of shuffleArray(poolMeanings)) {
        if (distractors.length >= 3) break;
        if (!used.has(m)) {
          used.add(m);
          distractors.push(m);
        }
      }
    }

    if (distractors.length < 3) {
      continue;
    }

    const rawOptions = shuffleArray([
      { meaning: correctMeaning, isCorrect: true },
      ...distractors.map((m) => ({ meaning: m, isCorrect: false })),
    ]);

    const options: TestOption[] = rawOptions.map((opt, idx) => ({
      id: `opt_${idx + 1}`,
      meaning: opt.meaning,
    }));

    const correctIdx = rawOptions.findIndex((o) => o.isCorrect);
    const correctOptionId = options[correctIdx].id;

    questions.push({
      wordId: target.id,
      word: target.word.trim(),
      options,
      correctOptionId,
    });
  }

  return questions;
}
