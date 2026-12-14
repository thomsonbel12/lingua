import { describe, it, expect, beforeEach } from "vitest";
import type { Language, User } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { getLeaderboard } from "@/server/ranking/leaderboard";
import { examPoints } from "@/server/ranking/rules";
import { NOW, DAY, HOUR, ago, mkUser, mkLang, mkExam, mkAttempt, mkVocabSet, mkReview } from "./helpers/ranking";

let ja: Language, ko: Language, author: User;
const board = (o: Partial<Parameters<typeof getLeaderboard>[0]> = {}) => getLeaderboard({ scope: { kind: "GLOBAL" }, period: "ALL", now: NOW, ...o });
const names = async (o: Partial<Parameters<typeof getLeaderboard>[0]> = {}) => (await board(o)).rows.map((r) => `${r.displayName}:${r.points}`);

beforeEach(async () => {
  await resetDb();
  ja = await mkLang("ja"); ko = await mkLang("ko");
  author = await mkUser("Tác giả");
});

describe("điểm bài thi", () => {
  it("5/5 trên đề 5 câu = 25, 3/5 = 15, xếp hạng đúng", async () => {
    const a = await mkUser("A"); const b = await mkUser("B"); const e = await mkExam({ authorId: author.id, languageId: ja.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5 }); await mkAttempt({ userId: b.id, examId: e.id, score: 3 });
    const r = (await board()).rows;
    expect(r.map((x) => [x.displayName, x.rank, x.points])).toEqual([["A", 1, 25], ["B", 2, 15]]);
    expect(r[0]).toMatchObject({ examPoints: 25, vocabPoints: 0 });
  });

  it("chỉ lượt tốt nhất của mỗi đề, không cộng dồn", async () => {
    const a = await mkUser("A"); const e = await mkExam({ authorId: author.id, languageId: ja.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 2 }); await mkAttempt({ userId: a.id, examId: e.id, score: 5 });
    expect(await names()).toEqual(["A:25"]);
  });

  it.each([
    ["nộp trễ", { late: true }], ["đang làm dở", { status: "IN_PROGRESS" as const }], ["bỏ dở", { status: "ABANDONED" as const }],
  ])("lượt %s không tính", async (_n, extra) => {
    const a = await mkUser("A"); const e = await mkExam({ authorId: author.id, languageId: ja.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5, ...extra });
    expect((await board()).total).toBe(0);
  });

  it("lượt nộp trễ không che lượt đúng hạn thấp hơn", async () => {
    const a = await mkUser("A"); const e = await mkExam({ authorId: author.id, languageId: ja.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5, late: true }); await mkAttempt({ userId: a.id, examId: e.id, score: 2 });
    expect(await names()).toEqual(["A:10"]);
  });

  it("đề tự tạo không tính; đề 4 câu không lên bảng công khai", async () => {
    const a = await mkUser("A"); const own = await mkExam({ authorId: a.id, languageId: ja.id }); const small = await mkExam({ authorId: author.id, languageId: ja.id, questionCount: 4 });
    await mkAttempt({ userId: a.id, examId: own.id, score: 5 }); await mkAttempt({ userId: a.id, examId: small.id, score: 4, questionCount: 4 });
    expect((await board()).total).toBe(0);
  });

  it.each([
    ["PRIVATE", { visibility: "PRIVATE" as const }], ["UNLISTED", { visibility: "UNLISTED" as const }],
    ["chờ duyệt", { status: "PENDING_REVIEW" as const }], ["ẩn", { status: "HIDDEN" as const }], ["đã gỡ", { status: "REMOVED" as const }],
  ])("đề %s không đưa điểm lên bảng", async (_n, extra) => {
    const a = await mkUser("A"); const e = await mkExam({ authorId: author.id, languageId: ja.id, ...extra });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5 });
    expect((await board()).total).toBe(0);
  });

  it("đề thuộc lớp không đưa điểm lên bảng toàn trang và theo ngôn ngữ", async () => {
    const a = await mkUser("A");
    const cls = await prisma.classroom.create({ data: { name: "L", languageId: ja.id, ownerId: author.id, visibility: "PRIVATE", inviteCode: "c1", members: { create: [{ userId: author.id, role: "OWNER" }, { userId: a.id }] } } });
    const e = await mkExam({ authorId: author.id, languageId: ja.id, classId: cls.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5 });
    expect((await board()).total).toBe(0);
    expect((await board({ scope: { kind: "LANGUAGE", languageId: ja.id } })).total).toBe(0);
  });

  it("điểm theo bản chụp: sửa đề còn 1 câu hoặc xóa đề", async () => {
    const a = await mkUser("A"); const e = await mkExam({ authorId: author.id, languageId: ja.id, questionCount: 10 });
    await mkAttempt({ userId: a.id, examId: e.id, score: 10, questionCount: 10, maxScore: 10 });
    await prisma.question.deleteMany({ where: { contentId: e.id, position: { gt: 0 } } });
    expect(await names()).toEqual(["A:50"]);
    await prisma.content.delete({ where: { id: e.id } });
    expect((await board()).total).toBe(0);
  });
});

describe("trần theo tác giả", () => {
  it("6 đề đầy điểm của cùng tác giả = 150; 20 đề = 300 (không phải 500); tác giả khác cộng thêm", async () => {
    const a = await mkUser("A"); const other = await mkUser("Khác");
    for (let i = 0; i < 6; i++) await mkAttempt({ userId: a.id, examId: (await mkExam({ authorId: author.id, languageId: ja.id })).id, score: 5 });
    expect(await names()).toEqual(["A:150"]);
    for (let i = 0; i < 14; i++) await mkAttempt({ userId: a.id, examId: (await mkExam({ authorId: author.id, languageId: ja.id })).id, score: 5 });
    expect(await names()).toEqual(["A:300"]);
    await mkAttempt({ userId: a.id, examId: (await mkExam({ authorId: other.id, languageId: ja.id })).id, score: 5 });
    expect(await names()).toEqual(["A:325"]);
  });
});

describe("điểm từ vựng", () => {
  it("3 từ đúng trong ngày = 3; một từ 5 lần = 1; sai không tính; mỗi ngày cộng riêng", async () => {
    const a = await mkUser("A"); const { items } = await mkVocabSet({ authorId: author.id, languageId: ja.id });
    for (const it of items) await mkReview({ userId: a.id, vocabItemId: it.id });
    for (let i = 0; i < 5; i++) await mkReview({ userId: a.id, vocabItemId: items[0].id, kind: "QUIZ" });
    await mkReview({ userId: a.id, vocabItemId: items[1].id, correct: false });
    expect(await names()).toEqual(["A:3"]);
    await mkReview({ userId: a.id, vocabItemId: items[0].id, createdAt: ago(DAY) });
    expect(await names()).toEqual(["A:4"]);
  });

  it("trần 50 mỗi ngày", async () => {
    const a = await mkUser("A"); const { items } = await mkVocabSet({ authorId: author.id, languageId: ja.id, words: 60 });
    for (const it of items) await mkReview({ userId: a.id, vocabItemId: it.id });
    expect(await names()).toEqual(["A:50"]);
  });

  it("bộ tự tạo, riêng tư, thuộc lớp không tính ở bảng toàn trang", async () => {
    const a = await mkUser("A");
    const own = await mkVocabSet({ authorId: a.id, languageId: ja.id }); const priv = await mkVocabSet({ authorId: author.id, languageId: ja.id, visibility: "PRIVATE" });
    for (const it of [...own.items, ...priv.items]) await mkReview({ userId: a.id, vocabItemId: it.id });
    expect((await board()).total).toBe(0);
  });
});

describe("mốc thời gian", () => {
  it("tuần: Chủ nhật 23:59:59 thuộc tuần cũ, thứ Hai 00:00:00 thuộc tuần mới (giờ VN)", async () => {
    const a = await mkUser("A"); const b = await mkUser("B"); const e = await mkExam({ authorId: author.id, languageId: ja.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5, submittedAt: new Date("2026-12-13T23:59:59+07:00") });
    await mkAttempt({ userId: b.id, examId: e.id, score: 5, submittedAt: new Date("2026-12-14T00:00:00+07:00") });
    expect(await names({ period: "WEEK" })).toEqual(["B:25"]);
    expect((await names({ period: "ALL" })).sort()).toEqual(["A:25", "B:25"]);
  });

  it("từ vựng: 23:59:59 CN và 00:00:01 T2 là hai ngày khác nhau; tuần chỉ đếm ngày mới", async () => {
    const a = await mkUser("A"); const { items } = await mkVocabSet({ authorId: author.id, languageId: ja.id });
    await mkReview({ userId: a.id, vocabItemId: items[0].id, createdAt: new Date("2026-12-13T23:59:59+07:00") });
    await mkReview({ userId: a.id, vocabItemId: items[0].id, createdAt: new Date("2026-12-14T00:00:01+07:00") });
    expect(await names({ period: "ALL" })).toEqual(["A:2"]);
    expect(await names({ period: "WEEK" })).toEqual(["A:1"]);
  });

  it("bảng tuần: lượt tốt nhất chỉ xét trong tuần", async () => {
    const a = await mkUser("A"); const e = await mkExam({ authorId: author.id, languageId: ja.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5, submittedAt: ago(10 * DAY) }); await mkAttempt({ userId: a.id, examId: e.id, score: 2, submittedAt: ago(HOUR) });
    expect(await names({ period: "WEEK" })).toEqual(["A:10"]);
    expect(await names({ period: "ALL" })).toEqual(["A:25"]);
  });
});

describe("theo ngôn ngữ", () => {
  it("chỉ tính đề và bộ từ vựng của ngôn ngữ đó", async () => {
    const a = await mkUser("A"); const ej = await mkExam({ authorId: author.id, languageId: ja.id }); const ek = await mkExam({ authorId: author.id, languageId: ko.id });
    const vk = await mkVocabSet({ authorId: author.id, languageId: ko.id });
    await mkAttempt({ userId: a.id, examId: ej.id, score: 5 }); await mkAttempt({ userId: a.id, examId: ek.id, score: 3 }); await mkReview({ userId: a.id, vocabItemId: vk.items[0].id });
    expect(await names({ scope: { kind: "LANGUAGE", languageId: ja.id } })).toEqual(["A:25"]);
    expect(await names({ scope: { kind: "LANGUAGE", languageId: ko.id } })).toEqual(["A:16"]);
    expect(await names()).toEqual(["A:41"]);
  });
});

describe("người dùng, hạng và phân trang", () => {
  it("bị khóa, hạn chế, 0 điểm vắng mặt", async () => {
    const e = await mkExam({ authorId: author.id, languageId: ja.id });
    const ok = await mkUser("OK"); const banned = await mkUser("Khóa", { status: "BANNED" }); const restricted = await mkUser("Hạn chế", { status: "RESTRICTED" }); await mkUser("Không điểm");
    for (const u of [ok, banned, restricted]) await mkAttempt({ userId: u.id, examId: e.id, score: 5 });
    expect(await names()).toEqual(["OK:25"]);
  });

  it("cùng điểm cùng hạng (1, 1, 3); thứ tự ổn định theo tên", async () => {
    const e = await mkExam({ authorId: author.id, languageId: ja.id });
    const [c, a, b, d] = [await mkUser("C"), await mkUser("A"), await mkUser("B"), await mkUser("D")];
    for (const u of [a, c]) await mkAttempt({ userId: u.id, examId: e.id, score: 5 });
    await mkAttempt({ userId: b.id, examId: e.id, score: 3 }); await mkAttempt({ userId: d.id, examId: e.id, score: 3 });
    const one = (await board()).rows.map((r) => [r.displayName, r.rank]); const two = (await board()).rows.map((r) => [r.displayName, r.rank]);
    expect(one).toEqual([["A", 1], ["C", 1], ["B", 3], ["D", 3]]); expect(two).toEqual(one);
  });

  it("phân trang: limit 10 trong 60 người; me ở hạng 55; giới hạn limit", async () => {
    const e = await mkExam({ authorId: author.id, languageId: ja.id }); const users: User[] = [];
    for (let i = 0; i < 60; i++) { const u = await mkUser(`U${String(i).padStart(2, "0")}`); users.push(u); await mkAttempt({ userId: u.id, examId: e.id, score: 1 + (i % 5) ? 1 + (i % 5) : 5, maxScore: 5 }); }
    const l = await board({ limit: 10, viewerId: users[0].id });
    expect(l.rows).toHaveLength(10); expect(l.total).toBe(60); expect(l.me?.userId).toBe(users[0].id);
    // người ở hạng thấp nhất không nằm trong 10 dòng đầu nhưng vẫn có `me`
    const lowest = (await board({ limit: 100 })).rows.at(-1)!;
    const l2 = await board({ limit: 10, viewerId: lowest.userId });
    expect(l2.rows.some((r) => r.userId === lowest.userId)).toBe(false); expect(l2.me?.rank).toBe(lowest.rank);
    expect((await board({ limit: 0 })).rows).toHaveLength(1);
    expect((await board({ limit: 1000 })).rows).toHaveLength(60);
    expect((await board({ viewerId: (await mkUser("Mới")).id })).me).toBeNull();
  });
});

describe("nhất quán với examPoints", () => {
  it.each([[1, 3, 6], [4, 7, 9], [2, 2, 20], [5, 5, 5], [7, 9, 25]])("(%i/%i, %i câu)", async (score, max, q) => {
    const a = await mkUser("A"); const e = await mkExam({ authorId: author.id, languageId: ja.id, questionCount: q });
    await mkAttempt({ userId: a.id, examId: e.id, score, maxScore: max, questionCount: q });
    expect((await board()).rows[0].points).toBe(examPoints(score, max, q));
  });
});
