"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { recordReview } from "@/server/vocab/review";
import { checkPracticeAnswer } from "@/server/vocab/practice";

export async function recordReviewAction(vocabItemId: string, remembered: boolean): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  await recordReview(user, vocabItemId, remembered, "CARD");
}

export async function checkPracticeAnswerAction(vocabItemId: string, chosenMeaning: string): Promise<{ correct: boolean; correctMeaning: string }> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  return checkPracticeAnswer(user, vocabItemId, chosenMeaning);
}
