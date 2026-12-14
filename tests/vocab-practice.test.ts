import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language, Content } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser } from "@/server/auth/register";
import { createContent } from "@/server/content/service";
import { NotFoundError } from "@/server/errors";
import { buildPracticeRound, checkPracticeAnswer, PracticeError } from "@/server/vocab/practice";

let owner: User, learner: User, lang: Language;

async function mk(email: string) {
  const u = await registerUser({ email, password: "matkhau123", displayName: email });
  return prisma.user.update({ where: { id: u.id }, data: { createdAt: new Date(Date.now() - 7 * 864e5) } });
}
const mkSet = (vocabItems: { term: string; meaning: string }[], title = `Bộ ${Math.random()}`): Promise<Content> =>
  createContent(owner, { type: "VOCAB_SET", title, body: "", languageId: lang.id, visibility: "PUBLIC", vocabItems });

beforeEach(async () => {
  await resetDb();
  owner = await mk("owner@ex.com"); learner = await mk("learner@ex.com");
  lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
});

describe("luyện tập", () => {
  it("mỗi câu chứa nghĩa đúng, không trùng lặp, ≤ 4 lựa chọn", async () => {
    const words = ["mèo", "chó", "chim", "cá", "ngựa", "bò"].map((m, i) => ({ term: `t${i}`, meaning: m }));
    const set = await mkSet(words);
    const round = await buildPracticeRound(learner, set.id);
    expect(round).toHaveLength(6);
    for (const q of round) {
      const truth = words.find((w) => w.term === q.term)!.meaning;
      expect(q.choices).toContain(truth);
      expect(new Set(q.choices).size).toBe(q.choices.length);
      expect(q.choices.length).toBeLessThanOrEqual(4);
      expect(q.choices.length).toBeGreaterThanOrEqual(2);
    }
    expect(new Set(round.map((q) => q.vocabItemId)).size).toBe(6);
  });

  it("count giới hạn số câu", async () => {
    const set = await mkSet(Array.from({ length: 12 }, (_, i) => ({ term: `t${i}`, meaning: `m${i}` })));
    expect(await buildPracticeRound(learner, set.id, 5)).toHaveLength(5);
    expect(await buildPracticeRound(learner, set.id)).toHaveLength(10);
  });

  it("bộ 2 từ cho câu 2 lựa chọn, không lỗi", async () => {
    const set = await mkSet([{ term: "猫", meaning: "mèo" }, { term: "犬", meaning: "chó" }]);
    const round = await buildPracticeRound(learner, set.id);
    expect(round.map((q) => q.choices.length)).toEqual([2, 2]);
  });

  it("bộ 1 từ ném NOT_ENOUGH_WORDS", async () => {
    const set = await mkSet([{ term: "猫", meaning: "mèo" }]);
    await expect(buildPracticeRound(learner, set.id)).rejects.toMatchObject({ code: "NOT_ENOUGH_WORDS" });
    await expect(buildPracticeRound(learner, set.id)).rejects.toBeInstanceOf(PracticeError);
  });

  it("nghĩa trùng nhau giữa các từ không sinh lựa chọn trùng; nếu mọi nghĩa giống nhau thì NOT_ENOUGH_WORDS", async () => {
    const set = await mkSet([{ term: "a", meaning: "mèo" }, { term: "b", meaning: "mèo" }, { term: "c", meaning: "chó" }]);
    for (const q of await buildPracticeRound(learner, set.id)) expect(new Set(q.choices).size).toBe(q.choices.length);
    const same = await mkSet([{ term: "a", meaning: "x" }, { term: "b", meaning: "x" }]);
    await expect(buildPracticeRound(learner, same.id)).rejects.toMatchObject({ code: "NOT_ENOUGH_WORDS" });
  });

  it("checkPracticeAnswer đúng/sai và ghi VocabReview kind QUIZ", async () => {
    const set = await mkSet([{ term: "猫", meaning: "mèo" }, { term: "犬", meaning: "chó" }]);
    const cat = await prisma.vocabItem.findFirstOrThrow({ where: { contentId: set.id, term: "猫" } });
    expect(await checkPracticeAnswer(learner, cat.id, "mèo")).toEqual({ correct: true, correctMeaning: "mèo" });
    expect(await checkPracticeAnswer(learner, cat.id, "chó")).toEqual({ correct: false, correctMeaning: "mèo" });
    const rows = await prisma.vocabReview.findMany({ orderBy: { createdAt: "asc" } });
    expect(rows.map((r) => [r.kind, r.correct])).toEqual([["QUIZ", true], ["QUIZ", false]]);
    expect((await prisma.vocabProgress.findFirstOrThrow({ where: { vocabItemId: cat.id } })).box).toBe(0);
  });

  it("bộ không xem được: NotFoundError", async () => {
    const priv = await createContent(owner, { type: "VOCAB_SET", title: "R", body: "", languageId: lang.id, visibility: "PRIVATE", vocabItems: [{ term: "a", meaning: "b" }, { term: "c", meaning: "d" }] });
    const it0 = await prisma.vocabItem.findFirstOrThrow({ where: { contentId: priv.id } });
    await expect(buildPracticeRound(learner, priv.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(checkPracticeAnswer(learner, it0.id, "b")).rejects.toBeInstanceOf(NotFoundError);
  });
});
