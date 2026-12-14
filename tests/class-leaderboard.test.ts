import { describe, it, expect, beforeEach } from "vitest";
import type { Classroom, Language, User } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { getLeaderboard, getClassLeaderboard } from "@/server/ranking/leaderboard";
import { NOW, mkUser, mkLang, mkExam, mkAttempt, mkVocabSet, mkReview } from "./helpers/ranking";

let ja: Language, owner: User, a: User, outsider: User, cls: Classroom;
const board = (o: Partial<Parameters<typeof getLeaderboard>[0]> = {}) => getLeaderboard({ scope: { kind: "CLASS", classId: cls.id }, period: "ALL", now: NOW, ...o });
const names = async () => (await board()).rows.map((r) => `${r.displayName}:${r.points}`);
const assign = (contentId: string) => prisma.assignment.create({ data: { classId: cls.id, contentId } });
const mkClass = (visibility: "PUBLIC" | "PRIVATE", members: string[], inviteCode: string) =>
  prisma.classroom.create({ data: { name: "L", languageId: ja.id, ownerId: owner.id, visibility, inviteCode, members: { create: [{ userId: owner.id, role: "OWNER" }, ...members.map((userId) => ({ userId }))] } } });

beforeEach(async () => {
  await resetDb();
  ja = await mkLang("ja"); owner = await mkUser("Chủ lớp"); a = await mkUser("A"); outsider = await mkUser("Ngoài");
  cls = await mkClass("PRIVATE", [a.id], "c1");
});

describe("bảng theo lớp", () => {
  it("đề 2 câu của lớp tính điểm (không ngưỡng 5 câu) và không lên bảng toàn trang", async () => {
    const e = await mkExam({ authorId: owner.id, languageId: ja.id, classId: cls.id, questionCount: 2 });
    await mkAttempt({ userId: a.id, examId: e.id, score: 2, maxScore: 2, questionCount: 2 });
    expect(await names()).toEqual(["A:10"]);
    expect((await getLeaderboard({ scope: { kind: "GLOBAL" }, period: "ALL", now: NOW })).total).toBe(0);
  });

  it("không có trần theo tác giả: 20 đề đầy điểm = 500", async () => {
    for (let i = 0; i < 20; i++) { const e = await mkExam({ authorId: owner.id, languageId: ja.id, classId: cls.id }); await mkAttempt({ userId: a.id, examId: e.id, score: 5 }); }
    expect(await names()).toEqual(["A:500"]);
  });

  it("người không phải thành viên không có trên bảng; xóa thành viên thì biến mất ngay", async () => {
    const e = await mkExam({ authorId: owner.id, languageId: ja.id, classId: cls.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5 }); await mkAttempt({ userId: outsider.id, examId: e.id, score: 5 });
    expect(await names()).toEqual(["A:25"]);
    await prisma.classMember.delete({ where: { classId_userId: { classId: cls.id, userId: a.id } } });
    expect((await board()).total).toBe(0);
  });

  it("đề PRIVATE của chủ lớp được giao thì tính; bỏ giao thì điểm biến mất", async () => {
    const e = await mkExam({ authorId: owner.id, languageId: ja.id, visibility: "PRIVATE" });
    await assign(e.id);
    await mkAttempt({ userId: a.id, examId: e.id, score: 5 });
    expect(await names()).toEqual(["A:25"]);
    await prisma.assignment.deleteMany({ where: { classId: cls.id } });
    expect((await board()).total).toBe(0);
  });

  it("đề công khai không được giao thì không tính", async () => {
    const e = await mkExam({ authorId: owner.id, languageId: ja.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5 });
    expect((await board()).total).toBe(0);
  });

  it("chủ lớp làm đề của chính mình không có điểm; nộp trễ không tính; đề bị ẩn không tính", async () => {
    const own = await mkExam({ authorId: owner.id, languageId: ja.id, classId: cls.id });
    await mkAttempt({ userId: owner.id, examId: own.id, score: 5 });
    await mkAttempt({ userId: a.id, examId: own.id, score: 5, late: true });
    const hidden = await mkExam({ authorId: owner.id, languageId: ja.id, classId: cls.id, status: "HIDDEN" });
    await mkAttempt({ userId: a.id, examId: hidden.id, score: 5 });
    expect((await board()).total).toBe(0);
  });

  it("từ vựng của bộ được giao tính; trần 50 mỗi ngày vẫn áp", async () => {
    const { set, items } = await mkVocabSet({ authorId: owner.id, languageId: ja.id, visibility: "PRIVATE", words: 60 });
    await assign(set.id);
    for (const it of items) await mkReview({ userId: a.id, vocabItemId: it.id });
    expect(await names()).toEqual(["A:50"]);
  });
});

describe("getClassLeaderboard", () => {
  it("lớp private: khách và người ngoài nhận null; thành viên và admin xem được", async () => {
    const admin = await prisma.user.create({ data: { email: "ad@ex.com", passwordHash: "x", displayName: "Admin", role: "ADMIN" } });
    expect(await getClassLeaderboard(null, cls.id, "ALL")).toBeNull();
    expect(await getClassLeaderboard(outsider, cls.id, "ALL")).toBeNull();
    expect(await getClassLeaderboard(a, cls.id, "ALL")).not.toBeNull();
    expect(await getClassLeaderboard(admin, cls.id, "ALL")).not.toBeNull();
  });

  it("lớp public: khách xem được; lớp không tồn tại → null; me của người xem", async () => {
    const pub = await mkClass("PUBLIC", [a.id], "c2");
    const e = await mkExam({ authorId: owner.id, languageId: ja.id, classId: pub.id });
    await mkAttempt({ userId: a.id, examId: e.id, score: 5 });
    const guest = await getClassLeaderboard(null, pub.id, "ALL", { now: NOW });
    expect(guest?.rows.map((r) => r.displayName)).toEqual(["A"]);
    expect((await getClassLeaderboard(a, pub.id, "ALL", { now: NOW }))?.me?.points).toBe(25);
    expect(await getClassLeaderboard(null, "khong-ton-tai", "ALL")).toBeNull();
  });
});
