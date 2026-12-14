import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth/session";
import { getAttemptResult } from "@/server/exams/attempts";
import { NotFoundError } from "@/server/errors";
import { ResultView } from "@/components/exams/ResultView";

export const metadata: Metadata = { title: "Kết quả bài thi" };
export const dynamic = "force-dynamic";

export default async function ResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  const row = await prisma.attempt.findUnique({ where: { id: attemptId }, select: { userId: true, status: true } });
  if (!row || row.userId !== user.id) notFound();
  if (row.status === "IN_PROGRESS") redirect(`/thi/${attemptId}`);
  if (row.status !== "SUBMITTED") notFound();
  // Mất quyền vào nội dung (ví dụ bị xóa khỏi lớp) thì coi như không tồn tại.
  const result = await getAttemptResult(user, attemptId).catch((e) => { if (e instanceof NotFoundError) notFound(); throw e; });
  return <ResultView result={result} />;
}
