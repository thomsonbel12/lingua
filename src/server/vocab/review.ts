import type { User } from "@prisma/client";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import { canAccessContent } from "@/server/classes/access";

/** Số ngày chờ theo hộp Leitner 0..5. */
export const LEITNER_DAYS = [0, 1, 3, 7, 14, 30];
const MAX_BOX = LEITNER_DAYS.length - 1;
const DAY_MS = 864e5;

export type Card = {
  vocabItemId: string;
  term: string;
  meaning: string;
  pronunciation: string | null;
  example: string | null;
  isNew: boolean;
};

/** Tải bộ từ vựng người dùng được xem (kèm các từ) hoặc ném NotFoundError. */
export async function loadViewableSet(user: User, setId: string) {
  const set = await prisma.content.findUnique({ where: { id: setId }, include: { vocabItems: { orderBy: { position: "asc" } } } });
  if (!set || set.type !== "VOCAB_SET" || !(await canAccessContent(set, user))) throw new NotFoundError();
  return set;
}

export async function nextReviewCards(user: User, setId: string, limit = 20) {
  const set = await loadViewableSet(user, setId);
  const progress = await prisma.vocabProgress.findMany({
    where: { userId: user.id, vocabItemId: { in: set.vocabItems.map((v) => v.id) } },
  });
  const byItem = new Map(progress.map((p) => [p.vocabItemId, p]));
  const now = Date.now();
  const toCard = (v: (typeof set.vocabItems)[number], isNew: boolean): Card => ({
    vocabItemId: v.id, term: v.term, meaning: v.meaning, pronunciation: v.pronunciation, example: v.example, isNew,
  });
  const due = set.vocabItems
    .filter((v) => { const p = byItem.get(v.id); return p && p.dueAt.getTime() <= now; })
    .sort((a, b) => byItem.get(a.id)!.dueAt.getTime() - byItem.get(b.id)!.dueAt.getTime());
  const fresh = set.vocabItems.filter((v) => !byItem.has(v.id));
  return {
    cards: [...due.map((v) => toCard(v, false)), ...fresh.map((v) => toCard(v, true))].slice(0, Math.max(limit, 0)),
    dueCount: due.length,
    newCount: fresh.length,
    totalCount: set.vocabItems.length,
  };
}

export async function recordReview(
  user: User,
  vocabItemId: string,
  remembered: boolean,
  kind: "CARD" | "QUIZ" = "CARD",
): Promise<{ box: number; dueAt: Date }> {
  const item = await prisma.vocabItem.findUnique({ where: { id: vocabItemId }, include: { content: true } });
  if (!item || item.content.type !== "VOCAB_SET" || !(await canAccessContent(item.content, user))) throw new NotFoundError();

  const prev = await prisma.vocabProgress.findUnique({ where: { userId_vocabItemId: { userId: user.id, vocabItemId } } });
  const box = remembered ? Math.min((prev?.box ?? 0) + 1, MAX_BOX) : 0;
  const now = new Date();
  const dueAt = new Date(now.getTime() + LEITNER_DAYS[box] * DAY_MS);
  await prisma.$transaction([
    prisma.vocabProgress.upsert({
      where: { userId_vocabItemId: { userId: user.id, vocabItemId } },
      update: { box, dueAt, lastReviewedAt: now, ...(remembered ? { correctCount: { increment: 1 } } : {}) },
      create: { userId: user.id, vocabItemId, box, dueAt, lastReviewedAt: now, correctCount: remembered ? 1 : 0 },
    }),
    prisma.vocabReview.create({ data: { userId: user.id, vocabItemId, kind, correct: remembered } }),
  ]);
  return { box, dueAt };
}
