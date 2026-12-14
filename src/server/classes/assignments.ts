import type { Assignment, ContentType, User } from "@prisma/client";
import { prisma } from "@/server/db";
import { ContentError, ForbiddenError, NotFoundError } from "@/server/errors";
import { getClassRole } from "./access";

export type AssignmentView = { id: string; dueAt: Date | null; createdAt: Date; content: { id: string; title: string; type: ContentType } };

export type MemberResult = { userId: string; displayName: string } & (
  | { kind: "EXAM"; attempts: number; bestScore: number | null; maxScore: number | null; bestSubmittedAt: Date | null; afterDue: boolean }
  | { kind: "VOCAB_SET"; studied: number; total: number }
);

async function loadOwnedClass(user: User, classId: string) {
  const c = await prisma.classroom.findUnique({ where: { id: classId } });
  if (!c) throw new NotFoundError("Không tìm thấy lớp");
  if (c.ownerId !== user.id && user.role !== "ADMIN") throw new ForbiddenError();
  return c;
}

export async function assignContent(owner: User, classId: string, contentId: string, dueAt?: Date | null): Promise<Assignment> {
  const cls = await loadOwnedClass(owner, classId);
  const c = await prisma.content.findUnique({ where: { id: contentId } });
  const ok =
    c && (c.type === "EXAM" || c.type === "VOCAB_SET") && c.status === "PUBLISHED" &&
    (c.classId === classId || (c.classId === null && (c.authorId === cls.ownerId || c.visibility === "PUBLIC")));
  if (!ok) throw new ContentError("INVALID_ASSIGNMENT", "Không thể giao nội dung này cho lớp");
  return prisma.assignment.upsert({
    where: { classId_contentId: { classId, contentId } },
    update: { dueAt: dueAt ?? null },
    create: { classId, contentId, dueAt: dueAt ?? null },
  });
}

export async function unassign(owner: User, classId: string, assignmentId: string): Promise<void> {
  await loadOwnedClass(owner, classId);
  const res = await prisma.assignment.deleteMany({ where: { id: assignmentId, classId } });
  if (res.count === 0) throw new NotFoundError("Không tìm thấy bài giao");
}

const view = (a: { id: string; dueAt: Date | null; createdAt: Date; content: { id: string; title: string; type: ContentType } }): AssignmentView =>
  ({ id: a.id, dueAt: a.dueAt, createdAt: a.createdAt, content: { id: a.content.id, title: a.content.title, type: a.content.type } });

export async function listAssignments(viewer: User, classId: string): Promise<AssignmentView[]> {
  const cls = await prisma.classroom.findUnique({ where: { id: classId }, select: { visibility: true } });
  if (!cls) throw new NotFoundError("Không tìm thấy lớp");
  const role = await getClassRole(viewer, classId);
  if (role === null && viewer.role !== "ADMIN") {
    if (cls.visibility === "PRIVATE") throw new NotFoundError("Không tìm thấy lớp");
    return [];
  }
  const rows = await prisma.assignment.findMany({
    where: { classId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: { content: { select: { id: true, title: true, type: true } } },
  });
  return rows.map(view);
}

export async function getAssignmentResults(owner: User, classId: string, assignmentId: string): Promise<{ assignment: AssignmentView; rows: MemberResult[] }> {
  const cls = await loadOwnedClass(owner, classId);
  const a = await prisma.assignment.findFirst({
    where: { id: assignmentId, classId },
    include: { content: { select: { id: true, title: true, type: true } } },
  });
  if (!a) throw new NotFoundError("Không tìm thấy bài giao");
  const members = await prisma.classMember.findMany({
    where: { classId, userId: { not: cls.ownerId } },
    include: { user: { select: { id: true, displayName: true } } },
    orderBy: { joinedAt: "asc" },
  });
  const ids = members.map((m) => m.userId);
  let rows: MemberResult[];

  if (a.content.type === "EXAM") {
    const attempts = await prisma.attempt.findMany({
      where: { contentId: a.content.id, userId: { in: ids }, status: "SUBMITTED" },
      select: { userId: true, score: true, maxScore: true, submittedAt: true },
    });
    rows = members.map((m) => {
      const mine = attempts.filter((t) => t.userId === m.userId);
      const ratio = (t: (typeof mine)[number]) => (t.maxScore ? (t.score ?? 0) / t.maxScore : 0);
      const best = mine.reduce<(typeof mine)[number] | null>((b, t) => {
        if (!b) return t;
        const d = ratio(t) - ratio(b);
        return d > 0 || (d === 0 && (t.submittedAt?.getTime() ?? 0) < (b.submittedAt?.getTime() ?? 0)) ? t : b;
      }, null);
      return {
        kind: "EXAM", userId: m.userId, displayName: m.user.displayName, attempts: mine.length,
        bestScore: best?.score ?? null, maxScore: best?.maxScore ?? null, bestSubmittedAt: best?.submittedAt ?? null,
        afterDue: !!(a.dueAt && best?.submittedAt && best.submittedAt > a.dueAt),
      };
    });
  } else {
    const items = await prisma.vocabItem.findMany({ where: { contentId: a.content.id }, select: { id: true } });
    const progress = await prisma.vocabProgress.groupBy({
      by: ["userId"], where: { userId: { in: ids }, vocabItemId: { in: items.map((i) => i.id) } }, _count: { _all: true },
    });
    const counts = new Map(progress.map((p) => [p.userId, p._count._all]));
    rows = members.map((m) => ({ kind: "VOCAB_SET", userId: m.userId, displayName: m.user.displayName, studied: counts.get(m.userId) ?? 0, total: items.length }));
  }
  return { assignment: view(a), rows };
}

/** Nội dung chủ lớp có thể giao: đề và bộ từ vựng đã đăng của chính họ, không kể tài liệu của lớp khác. */
export async function listAssignable(owner: User, classId: string): Promise<{ id: string; title: string; type: ContentType }[]> {
  const cls = await loadOwnedClass(owner, classId);
  return prisma.content.findMany({
    where: { authorId: cls.ownerId, type: { in: ["EXAM", "VOCAB_SET"] }, status: "PUBLISHED", OR: [{ classId: null }, { classId }] },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, type: true },
  });
}

/** Các lớp (người xem là thành viên) đang giao nội dung này. */
export async function assignedClassesFor(user: User, contentId: string): Promise<{ id: string; name: string }[]> {
  const rows = await prisma.assignment.findMany({
    where: { contentId, class: { members: { some: { userId: user.id } } } },
    select: { class: { select: { id: true, name: true } } },
  });
  return rows.map((r) => r.class);
}
