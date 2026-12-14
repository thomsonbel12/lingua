"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { startAttempt } from "@/server/exams/attempts";

export async function startExamAction(examId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  const { attemptId } = await startAttempt(user, examId);
  redirect(`/thi/${attemptId}`);
}
