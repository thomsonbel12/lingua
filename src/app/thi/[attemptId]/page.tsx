import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth/session";
import { getAttemptForTaking } from "@/server/exams/attempts";
import { NotFoundError } from "@/server/errors";
import { ExamTaker } from "@/components/exams/ExamTaker";

export const metadata: Metadata = { title: "Làm bài thi" };
export const dynamic = "force-dynamic";

export default async function TakePage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  const row = await prisma.attempt.findUnique({ where: { id: attemptId }, select: { userId: true, status: true } });
  if (!row || row.userId !== user.id || row.status === "ABANDONED") notFound();
  if (row.status === "SUBMITTED") redirect(`/thi/${attemptId}/ket-qua`);
  const view = await getAttemptForTaking(user, attemptId).catch((e) => { if (e instanceof NotFoundError) notFound(); throw e; });
  return (
    <ExamTaker
      attemptId={view.attemptId} examTitle={view.examTitle} questions={view.questions}
      savedAnswers={view.savedAnswers} deadlineAt={view.deadlineAt?.toISOString() ?? null} serverNow={Date.now()}
    />
  );
}
