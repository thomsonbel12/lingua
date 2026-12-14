import type { User } from "@prisma/client";
import { prisma } from "../src/server/db";
import { seedLanguages } from "../src/server/languages";
import { hashPassword } from "../src/server/auth/password";
import { submitAttempt, startAttempt, getAttemptForTaking } from "../src/server/exams/attempts";
import type { LanguageSeed, Q } from "./seed-data/types";
import { ja } from "./seed-data/ja";
import { en } from "./seed-data/en";

const DAY = 24 * 3600 * 1000;

function toQuestion(q: Q, position: number) {
  const base = { position, prompt: q.prompt, explanation: q.explanation, points: 1 };
  switch (q.kind) {
    case "SINGLE": return { ...base, kind: q.kind, choices: q.choices, correct: [String(q.correct)] };
    case "MULTIPLE": return { ...base, kind: q.kind, choices: q.choices, correct: q.correct.map(String) };
    case "TRUE_FALSE": return { ...base, kind: q.kind, choices: [], correct: [String(q.correct)] };
    case "FILL": return { ...base, kind: q.kind, choices: [], correct: q.correct };
  }
}

async function seedContent(author: User, data: LanguageSeed) {
  const language = await prisma.language.findUniqueOrThrow({ where: { code: data.code } });
  const common = { languageId: language.id, authorId: author.id, visibility: "PUBLIC" as const, status: "PUBLISHED" as const };
  const exists = (title: string) => prisma.content.findFirst({ where: { authorId: author.id, title } });
  let created = 0;

  for (const s of data.vocab) {
    if (await exists(s.title)) continue;
    await prisma.content.create({ data: { ...common, type: "VOCAB_SET", title: s.title, body: s.body, vocabItems: { create: s.words.map((x, position) => ({ position, term: x.term, meaning: x.meaning, pronunciation: x.pronunciation, example: x.example })) } } });
    created++;
  }
  for (const l of data.lessons) {
    if (await exists(l.title)) continue;
    await prisma.content.create({ data: { ...common, type: "LESSON", title: l.title, body: l.body } });
    created++;
  }
  for (const e of data.exams) {
    if (await exists(e.title)) continue;
    await prisma.content.create({ data: { ...common, type: "EXAM", title: e.title, body: e.body, timeLimitSeconds: e.timeLimitSeconds, showAnswers: true, questions: { create: e.questions.map(toQuestion) } } });
    created++;
  }
  return created;
}

/** Học viên mẫu: làm đề thật qua dịch vụ thi và ôn từ vựng để bảng xếp hạng có dữ liệu. */
async function seedLearners(password: string) {
  const names = ["Linh Nguyễn", "Minh Trần", "Hà Phạm", "Khoa Lê", "Mai Võ", "Tuấn Đặng"];
  const exams = await prisma.content.findMany({ where: { type: "EXAM", status: "PUBLISHED", visibility: "PUBLIC", classId: null }, include: { questions: { orderBy: { position: "asc" } } } });
  const vocab = await prisma.vocabItem.findMany({ where: { content: { status: "PUBLISHED", visibility: "PUBLIC", classId: null } }, select: { id: true } });
  const passwordHash = await hashPassword(password);
  let seq = 0;
  for (const [i, displayName] of names.entries()) {
    const email = `demo${i + 1}@lingua.local`;
    let user = await prisma.user.findUnique({ where: { email } });
    if (user) continue;
    user = await prisma.user.create({ data: { email, passwordHash, displayName } });
    // Mỗi người làm một số đề với độ chính xác khác nhau (tất định).
    const skill = 0.95 - i * 0.12;
    for (const [j, exam] of exams.entries()) {
      if ((i + j) % 3 === 2) continue;
      const { attemptId } = await startAttempt(user, exam.id);
      const taking = await getAttemptForTaking(user, attemptId);
      const answers: Record<string, string[]> = {};
      for (const [k, q] of taking.questions.entries()) {
        const src = exam.questions[k];
        const right = ((++seq * 37) % 100) / 100 < skill;
        if (right) answers[q.id] = src.correct;
        else answers[q.id] = src.kind === "TRUE_FALSE" ? [src.correct[0] === "true" ? "false" : "true"] : src.kind === "FILL" ? ["?"] : ["99"];
      }
      await submitAttempt(user, attemptId, answers);
    }
    // Ôn từ vựng rải trong vài ngày gần đây.
    const days = 3 + (names.length - i);
    for (let d = 0; d < days; d++) {
      const count = 6 + ((i * 7 + d * 5) % 14);
      for (let n = 0; n < count; n++) {
        const item = vocab[(i * 131 + d * 17 + n * 3) % vocab.length];
        await prisma.vocabReview.create({ data: { userId: user.id, vocabItemId: item.id, kind: n % 2 ? "QUIZ" : "CARD", correct: (n + i) % 5 !== 0, createdAt: new Date(Date.now() - d * DAY - n * 60_000) } });
      }
    }
  }
}

async function main() {
  await seedLanguages();

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (email && adminPassword && !(await prisma.user.findUnique({ where: { email } }))) {
    await prisma.user.create({ data: { email, passwordHash: await hashPassword(adminPassword), displayName: "Quản trị viên", role: "ADMIN" } });
  }

  const authorEmail = "team@lingua.local";
  const author = (await prisma.user.findUnique({ where: { email: authorEmail } }))
    ?? (await prisma.user.create({ data: { email: authorEmail, passwordHash: await hashPassword(process.env.SEED_PASSWORD ?? crypto.randomUUID()), displayName: "Lingua Team" } }));

  const made = (await seedContent(author, ja)) + (await seedContent(author, en));
  if (process.env.SEED_DEMO !== "0") await seedLearners(process.env.SEED_PASSWORD ?? crypto.randomUUID());
  console.log(`Seed xong: ${made} nội dung mới (tiếng Nhật và tiếng Anh).`);
}

main().finally(() => prisma.$disconnect());
