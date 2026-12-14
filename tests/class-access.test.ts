import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language, Classroom, Content } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { canView } from "@/server/content/visibility";
import { getClassRole, canAccessContent, assertCanAccessContent } from "@/server/classes/access";
import { getContent } from "@/server/content/service";
import { NotFoundError } from "@/server/errors";
import { startAttempt, getAttemptForTaking, getAttemptResult, submitAttempt } from "@/server/exams/attempts";
import { nextReviewCards, recordReview } from "@/server/vocab/review";
import { buildPracticeRound, checkPracticeAnswer } from "@/server/vocab/practice";
import { reportContent } from "@/server/moderation/reports";

let owner: User, member: User, outsider: User, admin: User, lang: Language;
let priv: Classroom, pub: Classroom;

const mkUser = (email: string, role: "USER" | "ADMIN" = "USER") =>
  prisma.user.create({ data: { email, passwordHash: "x", displayName: email, role, createdAt: new Date(Date.now() - 7 * 864e5) } });
const mkClass = (visibility: "PUBLIC" | "PRIVATE", members: string[] = []) =>
  prisma.classroom.create({
    data: { name: `L ${visibility}`, languageId: lang.id, ownerId: owner.id, visibility, inviteCode: visibility === "PRIVATE" ? `c-${Math.random()}` : null,
      members: { create: [{ userId: owner.id, role: "OWNER" as const }, ...members.map((userId) => ({ userId }))] } },
  });
const mkDoc = (cls: Classroom | null, o: Partial<{ type: "POST" | "EXAM" | "VOCAB_SET"; visibility: "PUBLIC" | "PRIVATE" | "CLASS" | "UNLISTED"; status: "PUBLISHED" | "PENDING_REVIEW" }> = {}) =>
  prisma.content.create({
    data: {
      type: o.type ?? "POST", title: `T ${Math.random()}`, languageId: lang.id, authorId: owner.id,
      visibility: o.visibility ?? (cls ? "CLASS" : "PUBLIC"), status: o.status ?? "PUBLISHED", classId: cls?.id ?? null,
      ...(o.type === "EXAM" ? { questions: { create: [{ position: 0, kind: "SINGLE" as const, prompt: "Q", choices: ["a", "b"], correct: ["1"] }] } } : {}),
      ...(o.type === "VOCAB_SET" ? { vocabItems: { create: [{ position: 0, term: "猫", meaning: "mèo" }, { position: 1, term: "犬", meaning: "chó" }] } } : {}),
    },
  });

beforeEach(async () => {
  await resetDb();
  lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
  [owner, member, outsider, admin] = [await mkUser("o@ex.com"), await mkUser("m@ex.com"), await mkUser("x@ex.com"), await mkUser("ad@ex.com", "ADMIN")];
  priv = await mkClass("PRIVATE", [member.id]);
  pub = await mkClass("PUBLIC", [member.id]);
});

describe("canAccessContent", () => {
  it("tài liệu lớp PUBLIC: khách cũng xem được", async () => {
    const d = await mkDoc(pub);
    expect(await canAccessContent(d, null)).toBe(true);
    expect(await canAccessContent(d, outsider)).toBe(true);
  });

  it("tài liệu lớp PRIVATE: thành viên, tác giả, admin xem được; người ngoài và khách thì không", async () => {
    const d = await mkDoc(priv);
    expect(await canAccessContent(d, member)).toBe(true);
    expect(await canAccessContent(d, owner)).toBe(true);
    expect(await canAccessContent(d, admin)).toBe(true);
    expect(await canAccessContent(d, outsider)).toBe(false);
    expect(await canAccessContent(d, null)).toBe(false);
  });

  it("tài liệu lớp đang PENDING_REVIEW: thành viên không xem được", async () => {
    const d = await mkDoc(priv, { status: "PENDING_REVIEW" });
    expect(await canAccessContent(d, member)).toBe(false);
    expect(await canAccessContent(d, owner)).toBe(true);
  });

  it("canView đồng bộ từ chối visibility CLASS", async () => {
    const d = await mkDoc(priv);
    expect(canView(d, member, { direct: true })).toBe(false);
    expect(canView(d, null, { direct: true })).toBe(false);
  });

  it("nội dung cá nhân PRIVATE được giao: thành viên xem được, người ngoài không; bỏ giao thì mất quyền", async () => {
    const d = await mkDoc(null, { type: "EXAM", visibility: "PRIVATE" });
    expect(await canAccessContent(d, member)).toBe(false);
    const a = await prisma.assignment.create({ data: { classId: priv.id, contentId: d.id } });
    expect(await canAccessContent(d, member)).toBe(true);
    expect(await canAccessContent(d, outsider)).toBe(false);
    await prisma.assignment.delete({ where: { id: a.id } });
    expect(await canAccessContent(d, member)).toBe(false);
  });

  it("bị xóa khỏi lớp thì mất quyền ngay; getClassRole đúng", async () => {
    const d = await mkDoc(priv);
    expect(await getClassRole(owner, priv.id)).toBe("OWNER");
    expect(await getClassRole(member, priv.id)).toBe("MEMBER");
    expect(await getClassRole(outsider, priv.id)).toBeNull();
    expect(await getClassRole(null, priv.id)).toBeNull();
    await prisma.classMember.deleteMany({ where: { classId: priv.id, userId: member.id } });
    expect(await canAccessContent(d, member)).toBe(false);
    await expect(assertCanAccessContent(d, member)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("các nơi dùng quyền xem", () => {
  let exam: Content, set: Content, post: Content;
  beforeEach(async () => {
    exam = await mkDoc(priv, { type: "EXAM" }); set = await mkDoc(priv, { type: "VOCAB_SET" }); post = await mkDoc(priv);
  });

  it("người ngoài bị từ chối ở mọi đường", async () => {
    const item = (await prisma.vocabItem.findFirstOrThrow({ where: { contentId: set.id } }));
    await expect(startAttempt(outsider, exam.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(nextReviewCards(outsider, set.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(buildPracticeRound(outsider, set.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(recordReview(outsider, item.id, true)).rejects.toBeInstanceOf(NotFoundError);
    await expect(checkPracticeAnswer(outsider, item.id, "mèo")).rejects.toBeInstanceOf(NotFoundError);
    await expect(reportContent(outsider, post.id, "spam")).rejects.toBeInstanceOf(NotFoundError);
    expect(await getContent(post.id, outsider)).toBeNull();
    expect(await getContent(post.id, null)).toBeNull();
  });

  it("thành viên dùng được", async () => {
    const item = (await prisma.vocabItem.findFirstOrThrow({ where: { contentId: set.id } }));
    await expect(startAttempt(member, exam.id)).resolves.toHaveProperty("attemptId");
    await expect(nextReviewCards(member, set.id)).resolves.toBeDefined();
    await expect(buildPracticeRound(member, set.id)).resolves.toBeDefined();
    await expect(recordReview(member, item.id, true)).resolves.toBeDefined();
    await expect(reportContent(member, post.id, "spam")).resolves.toBeUndefined();
    expect((await getContent(post.id, member))?.id).toBe(post.id);
  });

  it("thành viên bị xóa khỏi lớp: không làm tiếp, không nộp, không xem lại kết quả cũ", async () => {
    const { attemptId } = await startAttempt(member, exam.id);
    const q = await prisma.question.findFirstOrThrow({ where: { contentId: exam.id } });
    await submitAttempt(member, attemptId, { [q.id]: ["1"] });
    const { attemptId: open } = await startAttempt(member, exam.id);
    await expect(getAttemptResult(member, attemptId)).resolves.toBeDefined();
    await prisma.classMember.deleteMany({ where: { classId: priv.id, userId: member.id } });
    await expect(getAttemptResult(member, attemptId)).rejects.toBeInstanceOf(NotFoundError);
    await expect(getAttemptForTaking(member, open)).rejects.toBeInstanceOf(NotFoundError);
    await expect(submitAttempt(member, open, {})).rejects.toBeInstanceOf(NotFoundError);
  });
});
