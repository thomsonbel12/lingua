import type { Content, Language, User, VocabItem } from "@prisma/client";
import { prisma } from "@/server/db";

export const NOW = new Date("2026-12-16T10:00:00+07:00"); // thứ Tư; tuần bắt đầu 2026-12-14 00:00 VN
export const ago = (ms: number) => new Date(NOW.getTime() - ms);
export const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;

let seq = 0;
export const mkLang = (code = "ja") => prisma.language.create({ data: { code, name: `Ngôn ngữ ${code}`, status: "APPROVED" } });

export function mkUser(name: string, o: { status?: "ACTIVE" | "RESTRICTED" | "BANNED" } = {}): Promise<User> {
  return prisma.user.create({ data: { email: `${name}-${++seq}@ex.com`, passwordHash: "x", displayName: name, status: o.status ?? "ACTIVE", createdAt: new Date(NOW.getTime() - 30 * DAY) } });
}

export function mkExam(o: { authorId: string; languageId: string; questionCount?: number; visibility?: "PUBLIC" | "PRIVATE" | "UNLISTED" | "CLASS"; status?: "PUBLISHED" | "PENDING_REVIEW" | "HIDDEN" | "REMOVED"; classId?: string }): Promise<Content> {
  const n = o.questionCount ?? 5;
  return prisma.content.create({
    data: {
      type: "EXAM", title: `Đề ${++seq}`, languageId: o.languageId, authorId: o.authorId,
      visibility: o.visibility ?? (o.classId ? "CLASS" : "PUBLIC"), status: o.status ?? "PUBLISHED", classId: o.classId,
      questions: { create: Array.from({ length: n }, (_, position) => ({ position, kind: "TRUE_FALSE" as const, prompt: `Q${position}`, correct: ["true"] })) },
    },
  });
}

export function mkAttempt(o: { userId: string; examId: string; score: number; maxScore?: number; questionCount?: number; late?: boolean; status?: "SUBMITTED" | "IN_PROGRESS" | "ABANDONED"; submittedAt?: Date }) {
  return prisma.attempt.create({
    data: {
      userId: o.userId, contentId: o.examId, status: o.status ?? "SUBMITTED", late: o.late ?? false,
      score: o.score, maxScore: o.maxScore ?? o.questionCount ?? 5,
      questions: Array.from({ length: o.questionCount ?? 5 }, (_, i) => ({ id: `q${i}` })),
      submittedAt: o.submittedAt ?? ago(HOUR),
    },
  });
}

export async function mkVocabSet(o: { authorId: string; languageId: string; words?: number; visibility?: "PUBLIC" | "PRIVATE" | "CLASS"; status?: "PUBLISHED" | "PENDING_REVIEW"; classId?: string }): Promise<{ set: Content; items: VocabItem[] }> {
  const set = await prisma.content.create({
    data: { type: "VOCAB_SET", title: `Bộ ${++seq}`, languageId: o.languageId, authorId: o.authorId, visibility: o.visibility ?? (o.classId ? "CLASS" : "PUBLIC"), status: o.status ?? "PUBLISHED", classId: o.classId,
      vocabItems: { create: Array.from({ length: o.words ?? 3 }, (_, position) => ({ position, term: `t${position}`, meaning: `m${position}` })) } },
    include: { vocabItems: { orderBy: { position: "asc" } } },
  });
  return { set, items: set.vocabItems };
}

export const mkReview = (o: { userId: string; vocabItemId: string; correct?: boolean; kind?: "CARD" | "QUIZ"; createdAt?: Date }) =>
  prisma.vocabReview.create({ data: { userId: o.userId, vocabItemId: o.vocabItemId, kind: o.kind ?? "CARD", correct: o.correct ?? true, createdAt: o.createdAt ?? ago(HOUR) } });

export type { Language };
