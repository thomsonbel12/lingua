import type { User } from "@prisma/client";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import { canAccessContent } from "@/server/classes/access";
import { loadViewableSet, recordReview } from "./review";

export class PracticeError extends Error {
  constructor(public code: "NOT_ENOUGH_WORDS", message: string) {
    super(message);
  }
}

export type PracticeQuestion = { vocabItemId: string; term: string; choices: string[] };

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function buildPracticeRound(user: User, setId: string, count = 10): Promise<PracticeQuestion[]> {
  const set = await loadViewableSet(user, setId);
  const notEnough = new PracticeError("NOT_ENOUGH_WORDS", "Cần ít nhất 2 từ để luyện tập");
  if (set.vocabItems.length < 2) throw notEnough;

  const questions = shuffle(set.vocabItems)
    .slice(0, Math.max(count, 0))
    .map((item) => {
      const distractors = shuffle([...new Set(set.vocabItems.map((v) => v.meaning).filter((m) => m !== item.meaning))]).slice(0, 3);
      return { vocabItemId: item.id, term: item.term, choices: shuffle([item.meaning, ...distractors]) };
    })
    .filter((q) => q.choices.length >= 2);
  if (questions.length === 0) throw notEnough;
  return questions;
}

export async function checkPracticeAnswer(
  user: User,
  vocabItemId: string,
  chosenMeaning: string,
): Promise<{ correct: boolean; correctMeaning: string }> {
  const item = await prisma.vocabItem.findUnique({ where: { id: vocabItemId }, include: { content: true } });
  if (!item || item.content.type !== "VOCAB_SET" || !(await canAccessContent(item.content, user))) throw new NotFoundError();
  const correct = chosenMeaning === item.meaning;
  await recordReview(user, vocabItemId, correct, "QUIZ");
  return { correct, correctMeaning: item.meaning };
}
