import { randomBytes } from "node:crypto";
import type { ClassRole, Classroom, Language, User } from "@prisma/client";
import { prisma } from "@/server/db";
import { ContentError, ForbiddenError, NotFoundError } from "@/server/errors";
import { bannedWordsFilter } from "@/server/moderation/filters";
import { getClassRole } from "./access";

export type ClassInput = { name: string; description: string; languageId: string; visibility: "PUBLIC" | "PRIVATE" };

const MAX_NAME = 80;
const MAX_DESC = 1000;
const MAX_OWNED = 10;
const newCode = () => randomBytes(16).toString("base64url");
const INVALID_INVITE = () => new ContentError("INVALID_INVITE", "Link mời không còn hiệu lực");

function assertActive(user: User) {
  if (user.status === "BANNED") throw new ContentError("BANNED", "Tài khoản của bạn đã bị khóa");
}

async function loadManaged(user: User, id: string): Promise<Classroom> {
  const c = await prisma.classroom.findUnique({ where: { id } });
  if (!c) throw new NotFoundError("Không tìm thấy lớp");
  if (c.ownerId !== user.id && user.role !== "ADMIN") throw new ForbiddenError();
  return c;
}

async function checkText(user: User, name: string, description: string, visibility: "PUBLIC" | "PRIVATE") {
  if (!name) throw new ContentError("INVALID_NAME", "Hãy nhập tên lớp");
  if (name.length > MAX_NAME) throw new ContentError("INVALID_NAME", `Tên lớp tối đa ${MAX_NAME} ký tự`);
  if (description.length > MAX_DESC) throw new ContentError("INVALID_NAME", `Mô tả tối đa ${MAX_DESC} ký tự`);
  if (visibility === "PUBLIC") {
    const hasLink = /https?:\/\/|www\./i.test(`${name}\n${description}`);
    const banned = await bannedWordsFilter({ author: user, title: name, body: description, extraText: "", visibility: "PUBLIC" });
    if (hasLink || banned) throw new ContentError("BANNED_TEXT", "Tên hoặc mô tả lớp có nội dung không phù hợp");
  }
}

export async function createClass(user: User, input: ClassInput): Promise<Classroom> {
  assertActive(user);
  if (user.status === "RESTRICTED" && input.visibility === "PUBLIC") {
    throw new ContentError("RESTRICTED", "Tài khoản đang bị hạn chế nên chưa thể tạo lớp công khai");
  }
  const name = input.name.trim();
  const description = input.description.trim();
  await checkText(user, name, description, input.visibility);
  const lang = await prisma.language.findUnique({ where: { id: input.languageId } });
  if (!lang || lang.status !== "APPROVED") throw new ContentError("INVALID_LANGUAGE", "Ngôn ngữ không hợp lệ");
  return prisma.$transaction(async (tx) => {
    if (input.visibility === "PRIVATE") {
      const fresh = await tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { canCreatePrivateClass: true } });
      if (!fresh.canCreatePrivateClass) throw new ContentError("PLAN_REQUIRED", "Lớp riêng tư cần gói. Liên hệ quản trị viên để được bật.");
    }
    if ((await tx.classroom.count({ where: { ownerId: user.id } })) >= MAX_OWNED) {
      throw new ContentError("LIMIT_REACHED", `Bạn chỉ có thể sở hữu tối đa ${MAX_OWNED} lớp`);
    }
    return tx.classroom.create({
      data: {
        name, description, languageId: input.languageId, ownerId: user.id, visibility: input.visibility,
        inviteCode: input.visibility === "PRIVATE" ? newCode() : null,
        members: { create: { userId: user.id, role: "OWNER" } },
      },
    });
  });
}

export async function updateClass(user: User, id: string, patch: { name?: string; description?: string }): Promise<Classroom> {
  const c = await loadManaged(user, id);
  const name = patch.name === undefined ? c.name : patch.name.trim();
  const description = patch.description === undefined ? c.description : patch.description.trim();
  await checkText(user, name, description, c.visibility);
  return prisma.classroom.update({ where: { id }, data: { name, description } });
}

export async function deleteClass(user: User, id: string): Promise<void> {
  await loadManaged(user, id);
  await prisma.classroom.delete({ where: { id } });
}

export async function joinPublicClass(user: User, classId: string): Promise<void> {
  assertActive(user);
  const c = await prisma.classroom.findUnique({ where: { id: classId }, select: { visibility: true } });
  if (!c || c.visibility !== "PUBLIC") throw new NotFoundError("Không tìm thấy lớp");
  await prisma.classMember.createMany({ data: [{ classId, userId: user.id }], skipDuplicates: true });
}

export async function previewInvite(code: string) {
  if (!code) return null;
  const c = await prisma.classroom.findUnique({
    where: { inviteCode: code },
    select: { id: true, name: true, owner: { select: { displayName: true } }, _count: { select: { members: true } } },
  });
  return c ? { id: c.id, name: c.name, ownerName: c.owner.displayName, memberCount: c._count.members } : null;
}

export async function joinByInvite(user: User, code: string): Promise<{ classId: string }> {
  assertActive(user);
  const c = code ? await prisma.classroom.findUnique({ where: { inviteCode: code }, select: { id: true } }) : null;
  if (!c) throw INVALID_INVITE();
  await prisma.classMember.createMany({ data: [{ classId: c.id, userId: user.id }], skipDuplicates: true });
  return { classId: c.id };
}

export async function leaveClass(user: User, classId: string): Promise<void> {
  const role = await getClassRole(user, classId);
  if (role === "OWNER") throw new ContentError("OWNER_CANNOT_LEAVE", "Chủ lớp không thể rời lớp, hãy xóa lớp nếu không cần nữa");
  await prisma.classMember.deleteMany({ where: { classId, userId: user.id } });
}

export async function removeMember(owner: User, classId: string, userId: string): Promise<void> {
  const c = await loadManaged(owner, classId);
  if (c.ownerId === userId) throw new ContentError("OWNER_CANNOT_LEAVE", "Không thể xóa chủ lớp khỏi lớp");
  await prisma.classMember.deleteMany({ where: { classId, userId } });
}

export async function regenerateInvite(user: User, classId: string): Promise<string> {
  const c = await loadManaged(user, classId);
  if (c.visibility !== "PRIVATE") throw new ContentError("NOT_PRIVATE", "Chỉ lớp riêng tư mới có link mời");
  const inviteCode = newCode();
  await prisma.classroom.update({ where: { id: classId }, data: { inviteCode } });
  return inviteCode;
}

export type ClassView = Classroom & { language: Language; owner: Pick<User, "id" | "displayName">; memberCount: number; role: ClassRole | null };

const viewInclude = { language: true, owner: { select: { id: true, displayName: true } }, _count: { select: { members: true } } } as const;

export async function getClassForViewer(viewer: User | null, id: string): Promise<ClassView | null> {
  const c = await prisma.classroom.findUnique({ where: { id }, include: viewInclude });
  if (!c) return null;
  const role = await getClassRole(viewer, id);
  const isAdmin = viewer?.role === "ADMIN";
  if (c.visibility === "PRIVATE" && role === null && !isAdmin) return null;
  const { _count, ...rest } = c;
  const canSeeCode = role === "OWNER" || isAdmin;
  return { ...rest, inviteCode: canSeeCode ? c.inviteCode : null, memberCount: _count.members, role };
}

export async function listPublicClasses(filter: { languageId?: string; cursor?: string; take?: number }) {
  const take = filter.take ?? 20;
  const rows = await prisma.classroom.findMany({
    where: { visibility: "PUBLIC", languageId: filter.languageId },
    include: { language: true, _count: { select: { members: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: take + 1,
    ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 1 } : {}),
  });
  const page = rows.slice(0, take);
  return {
    items: page.map(({ _count, inviteCode: _i, ...c }) => ({ ...c, inviteCode: null, memberCount: _count.members })),
    nextCursor: rows.length > take ? page[page.length - 1].id : null,
  };
}

export async function listMyClasses(user: User): Promise<ClassView[]> {
  const rows = await prisma.classMember.findMany({
    where: { userId: user.id },
    orderBy: { joinedAt: "desc" },
    include: { class: { include: viewInclude } },
  });
  return rows.map(({ role, class: c }) => {
    const { _count, ...rest } = c;
    return { ...rest, inviteCode: role === "OWNER" ? c.inviteCode : null, memberCount: _count.members, role };
  });
}

export async function listMembers(user: User, classId: string) {
  await loadManaged(user, classId);
  const rows = await prisma.classMember.findMany({ where: { classId }, include: { user: { select: { displayName: true } } }, orderBy: { joinedAt: "asc" } });
  return rows.map((m) => ({ userId: m.userId, displayName: m.user.displayName, role: m.role, joinedAt: m.joinedAt }));
}

/** Quản trị viên bật/tắt cờ gói (bản đầu chưa có thanh toán thật). */
export async function setPrivateClassAllowed(admin: User, userId: string, allowed: boolean): Promise<void> {
  if (admin.role !== "ADMIN") throw new ForbiddenError();
  const res = await prisma.user.updateMany({ where: { id: userId }, data: { canCreatePrivateClass: allowed } });
  if (res.count === 0) throw new NotFoundError("Không tìm thấy người dùng");
}

/** Tài liệu của lớp mà `viewer` được thấy: chủ lớp và admin thấy cả bài chờ duyệt, người khác chỉ thấy bài đã đăng. */
export async function listClassMaterials(classId: string, viewer: User | null) {
  const privileged = viewer && (viewer.role === "ADMIN" || (await getClassRole(viewer, classId)) === "OWNER");
  return prisma.content.findMany({
    where: { classId, status: privileged ? { not: "REMOVED" } : "PUBLISHED" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: { language: true },
  });
}
