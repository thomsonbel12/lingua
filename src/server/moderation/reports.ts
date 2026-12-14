import type { Content, Report, User, UserStatus } from "@prisma/client";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { canAccessContent } from "@/server/classes/access";

export const REPORT_HIDE_THRESHOLD = 3;

function assertAdmin(u: User) {
  if (u.role !== "ADMIN") throw new ForbiddenError();
}

export async function reportContent(reporter: User, contentId: string, reason: string): Promise<void> {
  const text = reason.trim();
  if (!text) throw new Error("Hãy nhập lý do báo cáo");
  const c = await prisma.content.findUnique({ where: { id: contentId } });
  if (!c || !(await canAccessContent(c, reporter))) throw new NotFoundError();
  if (c.authorId === reporter.id) throw new ForbiddenError("Bạn không thể báo cáo nội dung của chính mình");
  await prisma.report.upsert({
    where: { contentId_reporterId: { contentId, reporterId: reporter.id } },
    update: {},
    create: { contentId, reporterId: reporter.id, reason: text.slice(0, 500) },
  });
  const count = await prisma.report.count({ where: { contentId } });
  if (count >= REPORT_HIDE_THRESHOLD && c.status === "PUBLISHED") {
    await prisma.content.update({ where: { id: contentId }, data: { status: "PENDING_REVIEW" } });
  }
}

export async function listReviewQueue(
  admin: User,
): Promise<(Content & { reports: Report[]; author: User })[]> {
  assertAdmin(admin);
  return prisma.content.findMany({
    where: { status: "PENDING_REVIEW" },
    orderBy: { updatedAt: "asc" },
    include: { reports: true, author: true },
  });
}

export async function decide(admin: User, contentId: string, action: "APPROVE" | "REMOVE"): Promise<void> {
  assertAdmin(admin);
  const c = await prisma.content.findUnique({ where: { id: contentId } });
  if (!c) throw new NotFoundError();
  if (action === "APPROVE") {
    await prisma.$transaction([
      prisma.report.deleteMany({ where: { contentId } }),
      prisma.content.update({ where: { id: contentId }, data: { status: "PUBLISHED" } }),
    ]);
  } else {
    await prisma.content.update({ where: { id: contentId }, data: { status: "REMOVED" } });
  }
}

export async function setUserStatus(admin: User, userId: string, status: UserStatus): Promise<void> {
  assertAdmin(admin);
  if (admin.id === userId) throw new ForbiddenError("Bạn không thể đổi trạng thái của chính mình");
  await prisma.user.update({ where: { id: userId }, data: { status } });
  if (status === "BANNED") await prisma.session.deleteMany({ where: { userId } });
}
