import type { BrowserContext } from "@playwright/test";
import { prisma } from "../../src/server/db";
import { registerUser } from "../../src/server/auth/register";
import { createSession } from "../../src/server/auth/session";
import { seedLanguages } from "../../src/server/languages";

export async function makeUser(email: string, o: { admin?: boolean; fresh?: boolean; name?: string } = {}) {
  const u = await registerUser({ email, password: "matkhau123", displayName: o.name ?? email.split("@")[0] });
  return prisma.user.update({
    where: { id: u.id },
    data: { role: o.admin ? "ADMIN" : "USER", ...(o.fresh ? {} : { createdAt: new Date(Date.now() - 7 * 864e5) }) },
  });
}

export async function signIn(context: BrowserContext, userId: string) {
  const token = await createSession(userId);
  await context.addCookies([{ name: "session", value: token, url: "http://localhost:3100" }]);
}

export { seedLanguages, prisma };

import { createContent } from "../../src/server/content/service";
import type { QuestionInput } from "../../src/server/exams/schema";

export const SECRET_EXPLANATION = "LOIGIAI-DUY-NHAT-123";
export const DEFAULT_QUESTIONS: QuestionInput[] = [
  { kind: "SINGLE", prompt: "Hai cộng hai bằng mấy?", choices: ["Ba", "Bốn", "Năm"], correct: ["1"], explanation: SECRET_EXPLANATION, points: 2 },
  { kind: "FILL", prompt: "Mèo tiếng Nhật là gì?", correct: ["猫", "ねこ"] },
  { kind: "TRUE_FALSE", prompt: "Trái đất hình cầu", correct: ["true"] },
];

export async function makeExam(authorId: string, o: { title?: string; questions?: QuestionInput[]; timeLimitMinutes?: number | null; showAnswers?: boolean; visibility?: "PUBLIC" | "PRIVATE" | "UNLISTED"; code?: string; classId?: string } = {}) {
  const author = await prisma.user.findUniqueOrThrow({ where: { id: authorId } });
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: o.code ?? "ja" } });
  return createContent(author, {
    type: "EXAM", title: o.title ?? `Đề thử ${Math.random().toString(36).slice(2, 7)}`, body: "", languageId: lang.id,
    visibility: o.visibility ?? "PUBLIC", questions: o.questions ?? DEFAULT_QUESTIONS,
    timeLimitMinutes: o.timeLimitMinutes === undefined ? 10 : o.timeLimitMinutes, showAnswers: o.showAnswers, classId: o.classId,
  });
}

export async function makeVocabSet(authorId: string, o: { title?: string; words?: [string, string][]; visibility?: "PUBLIC" | "PRIVATE" } = {}) {
  const author = await prisma.user.findUniqueOrThrow({ where: { id: authorId } });
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: "ja" } });
  return createContent(author, {
    type: "VOCAB_SET", title: o.title ?? `Bộ từ ${Math.random().toString(36).slice(2, 7)}`, body: "", languageId: lang.id,
    visibility: o.visibility ?? "PUBLIC",
    vocabItems: (o.words ?? [["猫", "mèo"], ["犬", "chó"], ["鳥", "chim"]]).map(([term, meaning]) => ({ term, meaning })),
  });
}

import { createClass } from "../../src/server/classes/service";

/** Tạo lớp học qua service; `members` là id những người được thêm làm thành viên. */
export async function makeClass(ownerId: string, o: { name?: string; visibility?: "PUBLIC" | "PRIVATE"; members?: string[]; code?: string } = {}) {
  const owner = await prisma.user.findUniqueOrThrow({ where: { id: ownerId } });
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: o.code ?? "ja" } });
  const visibility = o.visibility ?? "PUBLIC";
  if (visibility === "PRIVATE") await prisma.user.update({ where: { id: ownerId }, data: { canCreatePrivateClass: true } });
  const cls = await createClass(owner, { name: o.name ?? `Lớp ${Math.random().toString(36).slice(2, 7)}`, description: "", languageId: lang.id, visibility });
  for (const uid of o.members ?? []) await prisma.classMember.create({ data: { classId: cls.id, userId: uid } });
  return cls;
}

export async function setPlan(userId: string, on: boolean) {
  await prisma.user.update({ where: { id: userId }, data: { canCreatePrivateClass: on } });
}

/** Chủ lớp đăng một bài viết vào lớp. */
export async function classPost(ownerId: string, classId: string, title: string) {
  const owner = await prisma.user.findUniqueOrThrow({ where: { id: ownerId } });
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: "ja" } });
  return createContent(owner, { type: "POST", title, body: "nội dung", languageId: lang.id, visibility: "PUBLIC", classId });
}

/** Đề công khai nhiều câu chèn thẳng bằng Prisma (không qua kiểm duyệt) để dựng dữ liệu xếp hạng. */
export async function makeRankedExam(authorId: string, o: { code?: string; questions?: number; title?: string; classId?: string } = {}) {
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: o.code ?? "ja" } });
  const n = o.questions ?? 5;
  return prisma.content.create({
    data: {
      type: "EXAM", title: o.title ?? `Đề xếp hạng ${Math.random().toString(36).slice(2, 7)}`, languageId: lang.id, authorId,
      visibility: o.classId ? "CLASS" : "PUBLIC", status: "PUBLISHED", classId: o.classId,
      questions: { create: Array.from({ length: n }, (_, position) => ({ position, kind: "TRUE_FALSE" as const, prompt: `Câu ${position + 1}`, correct: ["true"] })) },
    },
  });
}

export function rankAttempt(userId: string, examId: string, score: number, o: { questions?: number; submittedAt?: Date; late?: boolean } = {}) {
  const n = o.questions ?? 5;
  return prisma.attempt.create({
    data: { userId, contentId: examId, status: "SUBMITTED", late: o.late ?? false, score, maxScore: n, questions: Array.from({ length: n }, (_, i) => ({ id: `q${i}` })), submittedAt: o.submittedAt ?? new Date() },
  });
}
