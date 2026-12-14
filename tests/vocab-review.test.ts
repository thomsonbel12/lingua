import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language, Content, VocabItem } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser } from "@/server/auth/register";
import { createContent } from "@/server/content/service";
import { NotFoundError } from "@/server/errors";
import { LEITNER_DAYS, nextReviewCards, recordReview } from "@/server/vocab/review";

let owner: User, learner: User, other: User, lang: Language, set: Content, items: VocabItem[];
const DAY = 864e5;

async function mk(email: string) {
  const u = await registerUser({ email, password: "matkhau123", displayName: email });
  return prisma.user.update({ where: { id: u.id }, data: { createdAt: new Date(Date.now() - 7 * DAY) } });
}

beforeEach(async () => {
  await resetDb();
  owner = await mk("owner@ex.com"); learner = await mk("learner@ex.com"); other = await mk("other@ex.com");
  lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
  set = await createContent(owner, {
    type: "VOCAB_SET", title: "Động vật", body: "", languageId: lang.id, visibility: "PUBLIC",
    vocabItems: [{ term: "猫", meaning: "mèo", pronunciation: "neko" }, { term: "犬", meaning: "chó" }, { term: "鳥", meaning: "chim" }, { term: "魚", meaning: "cá" }],
  });
  items = await prisma.vocabItem.findMany({ where: { contentId: set.id }, orderBy: { position: "asc" } });
});

describe("thẻ ghi nhớ", () => {
  it("thẻ chưa học đều là isNew, đếm đúng dueCount/newCount/totalCount", async () => {
    const r = await nextReviewCards(learner, set.id);
    expect(r.cards).toHaveLength(4);
    expect(r.cards.every((c) => c.isNew)).toBe(true);
    expect(r.cards.map((c) => c.term)).toEqual(["猫", "犬", "鳥", "魚"]);
    expect([r.dueCount, r.newCount, r.totalCount]).toEqual([0, 4, 4]);
  });

  it("nhớ: box tăng, dueAt = now + LEITNER_DAYS[box] ngày; quá hộp 5 giữ 5", async () => {
    const t0 = Date.now();
    const a = await recordReview(learner, items[0].id, true);
    expect(a.box).toBe(1);
    expect(a.dueAt.getTime() - t0).toBeGreaterThan(LEITNER_DAYS[1] * DAY - 5000);
    expect(a.dueAt.getTime() - t0).toBeLessThan(LEITNER_DAYS[1] * DAY + 5000);
    for (let i = 0; i < 8; i++) await recordReview(learner, items[0].id, true);
    const last = await recordReview(learner, items[0].id, true);
    expect(last.box).toBe(5);
    expect(last.dueAt.getTime() - Date.now()).toBeGreaterThan(29 * DAY);
    expect((await prisma.vocabProgress.findFirstOrThrow({ where: { userId: learner.id } })).correctCount).toBe(10);
  });

  it("quên: box về 0 và dueAt = now", async () => {
    await recordReview(learner, items[0].id, true); await recordReview(learner, items[0].id, true);
    const r = await recordReview(learner, items[0].id, false);
    expect(r.box).toBe(0);
    expect(Math.abs(r.dueAt.getTime() - Date.now())).toBeLessThan(5000);
  });

  it("thẻ chưa đến hạn không xuất hiện; thẻ đến hạn xuất hiện trước thẻ mới", async () => {
    await recordReview(learner, items[2].id, true);   // đến hạn sau 1 ngày
    await recordReview(learner, items[1].id, false);  // đến hạn ngay
    const r = await nextReviewCards(learner, set.id);
    expect(r.cards.map((c) => c.term)).toEqual(["犬", "猫", "魚"]);
    expect(r.cards[0].isNew).toBe(false);
    expect([r.dueCount, r.newCount, r.totalCount]).toEqual([1, 2, 4]);
  });

  it("limit giới hạn số thẻ, nhưng đếm vẫn là tổng", async () => {
    const r = await nextReviewCards(learner, set.id, 2);
    expect(r.cards).toHaveLength(2); expect(r.newCount).toBe(4);
  });

  it("mỗi lần ôn thêm một VocabReview với kind", async () => {
    await recordReview(learner, items[0].id, true);
    await recordReview(learner, items[0].id, false, "QUIZ");
    const rows = await prisma.vocabReview.findMany({ orderBy: { createdAt: "asc" } });
    expect(rows.map((r) => [r.kind, r.correct])).toEqual([["CARD", true], ["QUIZ", false]]);
  });

  it("bộ PRIVATE của người khác: NotFoundError; không phải bộ từ vựng cũng vậy", async () => {
    const priv = await createContent(owner, { type: "VOCAB_SET", title: "Riêng", body: "", languageId: lang.id, visibility: "PRIVATE", vocabItems: [{ term: "a", meaning: "b" }] });
    const pItem = await prisma.vocabItem.findFirstOrThrow({ where: { contentId: priv.id } });
    await expect(nextReviewCards(other, priv.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(recordReview(other, pItem.id, true)).rejects.toBeInstanceOf(NotFoundError);
    await expect(nextReviewCards(owner, priv.id)).resolves.toBeTruthy();
    const post = await createContent(owner, { type: "POST", title: "P", body: "", languageId: lang.id, visibility: "PUBLIC" });
    await expect(nextReviewCards(learner, post.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(recordReview(learner, "khong-co", true)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("tiến độ của mỗi người độc lập", async () => {
    await recordReview(learner, items[0].id, true);
    const r = await nextReviewCards(other, set.id);
    expect(r.cards.every((c) => c.isNew)).toBe(true);
  });
});
