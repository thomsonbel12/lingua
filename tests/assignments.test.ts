import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language, Classroom, Content } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { ContentError, ForbiddenError, NotFoundError } from "@/server/errors";
import { assignContent, unassign, listAssignments, getAssignmentResults } from "@/server/classes/assignments";
import { startAttempt } from "@/server/exams/attempts";

let owner: User, m1: User, m2: User, m3: User, outsider: User, lang: Language, cls: Classroom, pub: Classroom;
const mk = (email: string) => prisma.user.create({ data: { email, passwordHash: "x", displayName: `Tên ${email}`, createdAt: new Date(Date.now() - 7 * 864e5) } });
const doc = (o: { type?: "EXAM" | "VOCAB_SET" | "POST"; visibility?: "PUBLIC" | "PRIVATE" | "CLASS"; status?: "PUBLISHED" | "PENDING_REVIEW"; author?: User; classId?: string }) =>
  prisma.content.create({
    data: {
      type: o.type ?? "EXAM", title: `D ${Math.random()}`, languageId: lang.id, authorId: (o.author ?? owner).id,
      visibility: o.visibility ?? "PUBLIC", status: o.status ?? "PUBLISHED", classId: o.classId,
      ...((o.type ?? "EXAM") === "EXAM" ? { questions: { create: [{ position: 0, kind: "SINGLE" as const, prompt: "Q", choices: ["a", "b"], correct: ["1"] }] } } : {}),
      ...(o.type === "VOCAB_SET" ? { vocabItems: { create: ["a", "b", "c"].map((t, position) => ({ position, term: t, meaning: t + "!" })) } } : {}),
    },
  });
const err = async (p: Promise<unknown>) => p.then(() => null, (e) => e);
const attempt = (exam: Content, user: User, o: { score: number; max?: number; at?: Date; status?: "SUBMITTED" | "IN_PROGRESS" }) =>
  prisma.attempt.create({ data: { contentId: exam.id, userId: user.id, status: o.status ?? "SUBMITTED", questions: [], score: o.score, maxScore: o.max ?? 4, submittedAt: o.at ?? new Date() } });

beforeEach(async () => {
  await resetDb();
  lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
  [owner, m1, m2, m3, outsider] = [await mk("o@ex.com"), await mk("m1@ex.com"), await mk("m2@ex.com"), await mk("m3@ex.com"), await mk("x@ex.com")];
  cls = await prisma.classroom.create({ data: { name: "Riêng", languageId: lang.id, ownerId: owner.id, visibility: "PRIVATE", inviteCode: "c1",
    members: { create: [{ userId: owner.id, role: "OWNER" }, { userId: m1.id }, { userId: m2.id }, { userId: m3.id }] } } });
  pub = await prisma.classroom.create({ data: { name: "Công khai", languageId: lang.id, ownerId: owner.id, visibility: "PUBLIC", members: { create: [{ userId: owner.id, role: "OWNER" }] } } });
});

describe("assignContent", () => {
  it("giao được đề của lớp, bộ từ vựng PUBLIC của người khác, đề PRIVATE của chính chủ lớp", async () => {
    const mat = await doc({ visibility: "CLASS", classId: cls.id });
    const set = await doc({ type: "VOCAB_SET", author: outsider });
    const mine = await doc({ visibility: "PRIVATE" });
    for (const c of [mat, set, mine]) await expect(assignContent(owner, cls.id, c.id)).resolves.toBeDefined();
    await expect(startAttempt(m1, mine.id)).resolves.toBeDefined();
    expect(await err(startAttempt(outsider, mine.id))).toBeInstanceOf(NotFoundError);
  });

  it("từ chối nội dung không hợp lệ với INVALID_ASSIGNMENT", async () => {
    const other = await prisma.classroom.create({ data: { name: "Khác", languageId: lang.id, ownerId: owner.id, visibility: "PRIVATE", inviteCode: "c2", members: { create: { userId: owner.id, role: "OWNER" } } } });
    const cases = [
      await doc({ visibility: "PRIVATE", author: outsider }),
      await doc({ status: "PENDING_REVIEW" }),
      await doc({ type: "POST" }),
      await doc({ visibility: "CLASS", classId: other.id }),
    ];
    for (const c of cases) {
      const e = await err(assignContent(owner, cls.id, c.id));
      expect(e).toBeInstanceOf(ContentError); expect(e.code).toBe("INVALID_ASSIGNMENT");
    }
    expect(await prisma.assignment.count()).toBe(0);
  });

  it("thành viên thường giao → ForbiddenError", async () => {
    expect(await err(assignContent(m1, cls.id, (await doc({})).id))).toBeInstanceOf(ForbiddenError);
  });

  it("giao hai lần cùng nội dung chỉ một dòng, dueAt mới", async () => {
    const d = await doc({});
    await assignContent(owner, cls.id, d.id, new Date("2030-01-01"));
    const a = await assignContent(owner, cls.id, d.id, new Date("2031-01-01"));
    expect(await prisma.assignment.count()).toBe(1); expect(a.dueAt?.getFullYear()).toBe(2031);
  });

  it("bỏ giao: thành viên mất quyền với đề PRIVATE; unassign của lớp khác → NotFoundError", async () => {
    const d = await doc({ visibility: "PRIVATE" });
    const a = await assignContent(owner, cls.id, d.id);
    expect(await err(unassign(owner, pub.id, a.id))).toBeInstanceOf(NotFoundError);
    await unassign(owner, cls.id, a.id);
    expect(await err(startAttempt(m1, d.id))).toBeInstanceOf(NotFoundError);
  });
});

describe("listAssignments", () => {
  it("thành viên thấy; xóa nội dung thì bài giao biến mất; mới nhất trước", async () => {
    const d1 = await doc({}); const d2 = await doc({ type: "VOCAB_SET" });
    await assignContent(owner, cls.id, d1.id); await assignContent(owner, cls.id, d2.id);
    const list = await listAssignments(m1, cls.id);
    expect(list.map((x) => x.content.id)).toEqual([d2.id, d1.id]);
    await prisma.content.delete({ where: { id: d1.id } });
    expect((await listAssignments(m1, cls.id)).map((x) => x.content.id)).toEqual([d2.id]);
  });

  it("người ngoài lớp private → NotFoundError; người ngoài lớp public → []", async () => {
    expect(await err(listAssignments(outsider, cls.id))).toBeInstanceOf(NotFoundError);
    await assignContent(owner, pub.id, (await doc({})).id);
    expect(await listAssignments(outsider, pub.id)).toEqual([]);
  });
});

describe("getAssignmentResults", () => {
  it("đề: số lượt, điểm tốt nhất, sau hạn, người chưa làm, bỏ qua IN_PROGRESS, không có chủ lớp", async () => {
    const exam = await doc({});
    const due = new Date("2030-06-01T00:00:00Z");
    const a = await assignContent(owner, cls.id, exam.id, due);
    await attempt(exam, m1, { score: 1, at: new Date("2030-05-01") }); await attempt(exam, m1, { score: 3, at: new Date("2030-05-02") });
    await attempt(exam, m1, { score: 4, status: "IN_PROGRESS" });
    await attempt(exam, m2, { score: 4, at: new Date("2030-07-01") });
    const { assignment, rows } = await getAssignmentResults(owner, cls.id, a.id);
    expect(assignment.content.id).toBe(exam.id);
    expect(rows.map((r) => r.userId)).not.toContain(owner.id);
    expect(rows).toHaveLength(3);
    const by = Object.fromEntries(rows.map((r) => [r.userId, r]));
    expect(by[m1.id]).toMatchObject({ kind: "EXAM", attempts: 2, bestScore: 3, maxScore: 4, afterDue: false });
    expect(by[m2.id]).toMatchObject({ attempts: 1, bestScore: 4, afterDue: true });
    expect(by[m3.id]).toMatchObject({ attempts: 0, bestScore: null, maxScore: null, bestSubmittedAt: null, afterDue: false });
    expect(by[m1.id].displayName).toBe("Tên m1@ex.com");
  });

  it("thành viên thường xem kết quả → ForbiddenError", async () => {
    const a = await assignContent(owner, cls.id, (await doc({})).id);
    expect(await err(getAssignmentResults(m1, cls.id, a.id))).toBeInstanceOf(ForbiddenError);
  });

  it("bộ từ vựng: studied/total đúng", async () => {
    const set = await doc({ type: "VOCAB_SET" });
    const a = await assignContent(owner, cls.id, set.id);
    const items = await prisma.vocabItem.findMany({ where: { contentId: set.id } });
    for (const it of items.slice(0, 2)) await prisma.vocabProgress.create({ data: { userId: m1.id, vocabItemId: it.id } });
    const { rows } = await getAssignmentResults(owner, cls.id, a.id);
    const by = Object.fromEntries(rows.map((r) => [r.userId, r]));
    expect(by[m1.id]).toMatchObject({ kind: "VOCAB_SET", studied: 2, total: 3 });
    expect(by[m2.id]).toMatchObject({ studied: 0, total: 3 });
  });
});

describe("listAssignable", () => {
  it("chỉ liệt kê đề và bộ từ vựng đã đăng của chủ lớp (kể cả tài liệu lớp này), loại tài liệu lớp khác", async () => {
    const { listAssignable } = await import("@/server/classes/assignments");
    const mine = await doc({ visibility: "PRIVATE" }); const mat = await doc({ visibility: "CLASS", classId: cls.id });
    const set = await doc({ type: "VOCAB_SET" });
    const other = await prisma.classroom.create({ data: { name: "K", languageId: lang.id, ownerId: owner.id, visibility: "PRIVATE", inviteCode: "c9", members: { create: { userId: owner.id, role: "OWNER" } } } });
    await doc({ visibility: "CLASS", classId: other.id }); await doc({ type: "POST" }); await doc({ status: "PENDING_REVIEW" }); await doc({ author: outsider });
    const ids = (await listAssignable(owner, cls.id)).map((c) => c.id);
    expect(ids.sort()).toEqual([mine.id, mat.id, set.id].sort());
    expect(await err(listAssignable(m1, cls.id))).toBeInstanceOf(ForbiddenError);
  });
});
