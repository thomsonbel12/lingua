import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";

async function base() {
  const user = await prisma.user.create({ data: { email: "a@ex.com", passwordHash: "x", displayName: "A" } });
  const lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
  const exam = await prisma.content.create({
    data: { type: "EXAM", title: "Đề 1", languageId: lang.id, authorId: user.id, visibility: "PUBLIC", status: "PUBLISHED", timeLimitSeconds: 600 },
  });
  return { user, lang, exam };
}

describe("schema giai đoạn 2", () => {
  beforeEach(resetDb);

  it("lưu Question với choices/correct dạng mảng chuỗi Unicode", async () => {
    const { exam } = await base();
    const q = await prisma.question.create({
      data: { contentId: exam.id, position: 0, kind: "MULTIPLE", prompt: "Chọn", choices: ["日本語", "mèo", "العربية"], correct: ["0", "1"] },
    });
    const back = await prisma.question.findUniqueOrThrow({ where: { id: q.id } });
    expect(back.choices).toEqual(["日本語", "mèo", "العربية"]);
    expect(back.correct).toEqual(["0", "1"]);
    expect(back.points).toBe(1);
  });

  it("không tạo được hai VocabProgress cùng (userId, vocabItemId)", async () => {
    const { user, lang } = await base();
    const set = await prisma.content.create({ data: { type: "VOCAB_SET", title: "S", languageId: lang.id, authorId: user.id, visibility: "PUBLIC", status: "PUBLISHED" } });
    const item = await prisma.vocabItem.create({ data: { contentId: set.id, position: 0, term: "猫", meaning: "mèo" } });
    const data = { userId: user.id, vocabItemId: item.id };
    await prisma.vocabProgress.create({ data });
    await expect(prisma.vocabProgress.create({ data })).rejects.toThrow();
  });

  it("xóa Content xóa luôn Question và Attempt", async () => {
    const { user, exam } = await base();
    await prisma.question.create({ data: { contentId: exam.id, position: 0, kind: "SINGLE", prompt: "q", choices: ["a", "b"], correct: ["0"] } });
    await prisma.attempt.create({ data: { contentId: exam.id, userId: user.id, questions: [] } });
    await prisma.content.delete({ where: { id: exam.id } });
    expect(await prisma.question.count()).toBe(0);
    expect(await prisma.attempt.count()).toBe(0);
  });
});
