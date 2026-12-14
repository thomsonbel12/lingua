import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";

async function base() {
  const owner = await prisma.user.create({ data: { email: "a@ex.com", passwordHash: "x", displayName: "A" } });
  const member = await prisma.user.create({ data: { email: "b@ex.com", passwordHash: "x", displayName: "B" } });
  const lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
  const cls = await prisma.classroom.create({
    data: { name: "N5", languageId: lang.id, ownerId: owner.id, visibility: "PRIVATE", inviteCode: "code-1", members: { create: [{ userId: owner.id, role: "OWNER" }, { userId: member.id }] } },
  });
  return { owner, member, lang, cls };
}

describe("schema giai đoạn 3", () => {
  beforeEach(resetDb);

  it("inviteCode là duy nhất", async () => {
    const { owner, lang } = await base();
    await expect(prisma.classroom.create({ data: { name: "X", languageId: lang.id, ownerId: owner.id, visibility: "PRIVATE", inviteCode: "code-1" } })).rejects.toThrow();
  });

  it("không có hai thành viên cùng (classId, userId)", async () => {
    const { cls, member } = await base();
    await expect(prisma.classMember.create({ data: { classId: cls.id, userId: member.id } })).rejects.toThrow();
  });

  it("xóa Classroom kéo theo thành viên, bài giao và tài liệu của lớp", async () => {
    const { cls, owner, lang } = await base();
    const doc = await prisma.content.create({ data: { type: "POST", title: "T", languageId: lang.id, authorId: owner.id, visibility: "CLASS", status: "PUBLISHED", classId: cls.id } });
    await prisma.assignment.create({ data: { classId: cls.id, contentId: doc.id } });
    await prisma.classroom.delete({ where: { id: cls.id } });
    expect(await prisma.classMember.count()).toBe(0);
    expect(await prisma.assignment.count()).toBe(0);
    expect(await prisma.content.count()).toBe(0);
  });

  it("xóa Content được giao kéo theo Assignment", async () => {
    const { cls, owner, lang } = await base();
    const exam = await prisma.content.create({ data: { type: "EXAM", title: "E", languageId: lang.id, authorId: owner.id, visibility: "PUBLIC", status: "PUBLISHED" } });
    await prisma.assignment.create({ data: { classId: cls.id, contentId: exam.id } });
    await prisma.content.delete({ where: { id: exam.id } });
    expect(await prisma.assignment.count()).toBe(0);
  });

  it("canCreatePrivateClass mặc định false", async () => {
    const { owner } = await base();
    expect(owner.canCreatePrivateClass).toBe(false);
  });
});
