import type { ClassRole, Content, User } from "@prisma/client";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import { canView } from "@/server/content/visibility";

type ContentRef = Pick<Content, "id" | "authorId" | "visibility" | "status" | "classId">;
type Viewer = Pick<User, "id" | "role"> | null;

export async function getClassRole(viewer: Pick<User, "id"> | null, classId: string): Promise<ClassRole | null> {
  if (!viewer) return null;
  const m = await prisma.classMember.findUnique({ where: { classId_userId: { classId, userId: viewer.id } }, select: { role: true } });
  return m?.role ?? null;
}

/** Quyền xem nội dung khi mở trực tiếp: tính cả lớp học và bài được giao. Mặc định từ chối. */
export async function canAccessContent(content: ContentRef, viewer: Viewer): Promise<boolean> {
  if (viewer && (viewer.id === content.authorId || viewer.role === "ADMIN")) return true;
  if (content.status !== "PUBLISHED") return false;
  if (content.classId) {
    const cls = await prisma.classroom.findUnique({ where: { id: content.classId }, select: { visibility: true } });
    if (!cls) return false;
    if (cls.visibility === "PUBLIC") return true;
    return (await getClassRole(viewer, content.classId)) !== null;
  }
  if (canView(content, viewer, { direct: true })) return true;
  if (!viewer) return false;
  const assigned = await prisma.assignment.findFirst({
    where: { contentId: content.id, class: { members: { some: { userId: viewer.id } } } },
    select: { id: true },
  });
  return assigned !== null;
}

export async function assertCanAccessContent(content: ContentRef, viewer: Viewer): Promise<void> {
  if (!(await canAccessContent(content, viewer))) throw new NotFoundError();
}
