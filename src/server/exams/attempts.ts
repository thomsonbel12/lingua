import type { Attempt, Prisma, User } from "@prisma/client";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { canAccessContent } from "@/server/classes/access";
import { gradeAttempt, type Answer, type SnapshotQuestion } from "./grading";

export const GRACE_MS = 15_000;

export type TakingQuestion = Omit<SnapshotQuestion, "correct" | "explanation">;
export type TakingView = {
  attemptId: string;
  examTitle: string;
  deadlineAt: Date | null;
  questions: TakingQuestion[];
  savedAnswers: Record<string, Answer>;
};
export type AttemptResult = {
  attemptId: string;
  examId: string;
  examTitle: string;
  score: number;
  maxScore: number;
  late: boolean;
  submittedAt: Date;
  showAnswers: boolean;
  items: {
    question: TakingQuestion;
    yourAnswer: Answer | undefined;
    correct: boolean;
    earned: number;
    correctAnswer?: string[];
    explanation?: string | null;
  }[];
};

const snapshotOf = (a: Attempt) => a.questions as unknown as SnapshotQuestion[];
const pastDeadline = (a: Pick<Attempt, "deadlineAt">, now = Date.now()) =>
  a.deadlineAt !== null && now > a.deadlineAt.getTime() + GRACE_MS;

function sanitizeAnswers(raw: unknown, questions: SnapshotQuestion[]): Record<string, Answer> {
  const known = new Set(questions.map((q) => q.id));
  const out: Record<string, Answer> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!known.has(id) || !Array.isArray(v)) continue;
    const arr = v.filter((x): x is string => typeof x === "string").slice(0, 20).map((s) => s.slice(0, 1000));
    out[id] = arr;
  }
  return out;
}

const stripSecrets = ({ correct: _c, explanation: _e, ...rest }: SnapshotQuestion): TakingQuestion => rest;

async function loadOwned(user: User, attemptId: string) {
  const a = await prisma.attempt.findUnique({ where: { id: attemptId }, include: { content: true } });
  if (!a) throw new NotFoundError("Không tìm thấy lượt làm bài");
  if (a.userId !== user.id) throw new ForbiddenError();
  // Nội dung của lớp: mất quyền vào lớp thì mất luôn quyền với mọi lượt làm.
  if (a.content.classId && !(await canAccessContent(a.content, user))) throw new NotFoundError();
  return a;
}

export async function startAttempt(user: User, examId: string): Promise<{ attemptId: string }> {
  const exam = await prisma.content.findUnique({ where: { id: examId }, include: { questions: { orderBy: { position: "asc" } } } });
  if (!exam || exam.type !== "EXAM" || !(await canAccessContent(exam, user)) || exam.questions.length === 0) {
    throw new NotFoundError();
  }
  const open = await prisma.attempt.findFirst({ where: { userId: user.id, contentId: examId, status: "IN_PROGRESS" }, orderBy: { startedAt: "desc" } });
  if (open) {
    if (!pastDeadline(open)) return { attemptId: open.id };
    await prisma.attempt.updateMany({ where: { userId: user.id, contentId: examId, status: "IN_PROGRESS", id: open.id }, data: { status: "ABANDONED" } });
  }
  const snapshot: SnapshotQuestion[] = exam.questions.map((q) => ({
    id: q.id, kind: q.kind, prompt: q.prompt, choices: q.choices, correct: q.correct, explanation: q.explanation, points: q.points,
  }));
  const now = new Date();
  const created = await prisma.attempt.create({
    data: {
      contentId: examId, userId: user.id, startedAt: now,
      deadlineAt: exam.timeLimitSeconds ? new Date(now.getTime() + exam.timeLimitSeconds * 1000) : null,
      questions: snapshot as unknown as Prisma.InputJsonValue,
    },
  });
  return { attemptId: created.id };
}

export async function getAttemptForTaking(user: User, attemptId: string): Promise<TakingView> {
  const a = await loadOwned(user, attemptId);
  if (a.status !== "IN_PROGRESS") throw new ForbiddenError("Lượt làm bài này đã kết thúc");
  return {
    attemptId: a.id,
    examTitle: a.content.title,
    deadlineAt: a.deadlineAt,
    questions: snapshotOf(a).map(stripSecrets),
    savedAnswers: sanitizeAnswers(a.answers, snapshotOf(a)),
  };
}

export async function saveAnswers(user: User, attemptId: string, answers: Record<string, Answer>): Promise<void> {
  const a = await loadOwned(user, attemptId);
  if (a.status !== "IN_PROGRESS" || pastDeadline(a)) return;
  await prisma.attempt.update({
    where: { id: a.id },
    data: { answers: sanitizeAnswers(answers, snapshotOf(a)) as unknown as Prisma.InputJsonValue },
  });
}

function buildResult(a: Attempt & { content: { id: string; title: string; showAnswers: boolean } }): AttemptResult {
  const qs = snapshotOf(a);
  const answers = (a.answers ?? {}) as Record<string, Answer>;
  const graded = new Map((a.result as unknown as { questionId: string; correct: boolean; earned: number }[]).map((r) => [r.questionId, r]));
  const show = a.content.showAnswers;
  return {
    attemptId: a.id,
    examId: a.content.id,
    examTitle: a.content.title,
    score: a.score ?? 0,
    maxScore: a.maxScore ?? 0,
    late: a.late,
    submittedAt: a.submittedAt as Date,
    showAnswers: show,
    items: qs.map((q) => {
      const g = graded.get(q.id);
      return {
        question: stripSecrets(q),
        yourAnswer: answers[q.id],
        correct: g?.correct ?? false,
        earned: g?.earned ?? 0,
        ...(show ? { correctAnswer: q.correct, explanation: q.explanation } : {}),
      };
    }),
  };
}

export async function submitAttempt(user: User, attemptId: string, answers: Record<string, Answer>): Promise<AttemptResult> {
  const a = await loadOwned(user, attemptId);
  if (a.status === "SUBMITTED") return buildResult(a);
  if (a.status === "ABANDONED") throw new ForbiddenError("Lượt làm bài này đã hết hạn");
  const qs = snapshotOf(a);
  const clean = sanitizeAnswers(answers, qs);
  const graded = gradeAttempt(qs, clean);
  const now = new Date();
  const claimed = await prisma.attempt.updateMany({
    where: { id: a.id, status: "IN_PROGRESS" },
    data: {
      status: "SUBMITTED", submittedAt: now, late: pastDeadline(a, now.getTime()),
      answers: clean as unknown as Prisma.InputJsonValue,
      result: graded.perQuestion as unknown as Prisma.InputJsonValue,
      score: graded.score, maxScore: graded.maxScore,
    },
  });
  const fresh = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id }, include: { content: true } });
  void claimed; // nếu lượt khác đã nộp trước, `fresh` chứa kết quả của lượt đó
  return buildResult(fresh);
}

export async function getAttemptResult(user: User, attemptId: string): Promise<AttemptResult> {
  const a = await loadOwned(user, attemptId);
  if (a.status !== "SUBMITTED") throw new ForbiddenError("Bạn chưa nộp bài này");
  return buildResult(a);
}

export async function listMyAttempts(user: User, examId: string) {
  const rows = await prisma.attempt.findMany({
    where: { userId: user.id, contentId: examId, status: "SUBMITTED" },
    orderBy: { submittedAt: "desc" },
  });
  return rows.map((r) => ({ attemptId: r.id, score: r.score ?? 0, maxScore: r.maxScore ?? 0, submittedAt: r.submittedAt as Date, late: r.late }));
}
