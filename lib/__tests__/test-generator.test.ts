import assert from "node:assert/strict";
import test from "node:test";
import { generateTestQuestions } from "../test-generator";
import { WordItem } from "../word-queries";

const sampleWords: WordItem[] = [
  { id: 1, day: "day1", word: "resume", meaning: "이력서" },
  { id: 2, day: "day1", word: "applicant", meaning: "지원자" },
  { id: 3, day: "day1", word: "interview", meaning: "면접" },
  { id: 4, day: "day1", word: "hire", meaning: "고용하다" },
  { id: 5, day: "day1", word: "empty", meaning: "   " },
];

test("generateTestQuestions excludes empty meanings and creates 4 distinct options", () => {
  const qs = generateTestQuestions(sampleWords, sampleWords, 10);
  assert.equal(qs.length, 4);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    const meanings = new Set(q.options.map((o) => o.meaning));
    assert.equal(meanings.size, 4);
    assert.ok(q.options.some((o) => o.id === q.correctOptionId));
  }
});
