"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { saveAnswers, startAttempt, submitAttempt } from "@/server/exams/attempts";
import type { Answer } from "@/server/exams/grading";

export async function startExamAction(examId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  const { attemptId } = await startAttempt(user, examId);
  redirect(`/thi/${attemptId}`);
}


export async function saveAnswersAction(attemptId: string, answers: Record<string, Answer>): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await saveAnswers(user, attemptId, answers);
}

export async function submitAttemptAction(attemptId: string, answers: Record<string, Answer>): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  await submitAttempt(user, attemptId, answers);
  redirect(`/thi/${attemptId}/ket-qua`);
}
