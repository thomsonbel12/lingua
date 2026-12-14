"use server";

import { redirect } from "next/navigation";
import type { ContentType, Visibility } from "@prisma/client";
import { getCurrentUser } from "@/server/auth/session";
import { createContent, deleteContent, updateContent, type ContentInput } from "@/server/content/service";
import { ContentError } from "@/server/errors";
import { RateLimitError } from "@/server/moderation/rateLimit";
import { reportContent } from "@/server/moderation/reports";
import { LanguageError, proposeLanguage } from "@/server/languages";
import { ForbiddenError, NotFoundError } from "@/server/errors";

export type FormState = { error?: string; ok?: string };

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  return user;
}

function readInput(fd: FormData): ContentInput {
  const terms = fd.getAll("term").map(String);
  const meanings = fd.getAll("meaning").map(String);
  const prons = fd.getAll("pronunciation").map(String);
  const examples = fd.getAll("example").map(String);
  let questions: ContentInput["questions"];
  try {
    questions = JSON.parse(String(fd.get("questions") ?? "[]"));
  } catch {
    throw new ContentError("INVALID_QUESTION", "Dữ liệu câu hỏi không hợp lệ");
  }
  const minutesRaw = String(fd.get("timeLimitMinutes") ?? "").trim();
  return {
    questions,
    timeLimitMinutes: minutesRaw === "" ? null : Number(minutesRaw),
    showAnswers: fd.get("showAnswers") === "on",
    type: String(fd.get("type")) as ContentType,
    title: String(fd.get("title") ?? ""),
    body: String(fd.get("body") ?? ""),
    languageId: String(fd.get("languageId") ?? ""),
    visibility: String(fd.get("visibility") ?? "PUBLIC") as Visibility,
    classId: String(fd.get("classId") ?? "") || undefined,
    vocabItems: terms.map((term, i) => ({ term, meaning: meanings[i] ?? "", pronunciation: prons[i], example: examples[i] })),
  };
}

function toMessage(e: unknown): string {
  if (e instanceof ContentError || e instanceof RateLimitError || e instanceof ForbiddenError || e instanceof NotFoundError || e instanceof LanguageError) return e.message;
  throw e;
}

export async function createContentAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  let id: string;
  try {
    id = (await createContent(user, readInput(fd))).id;
  } catch (e) {
    return { error: toMessage(e) };
  }
  redirect(`/c/${id}`);
}

export async function updateContentAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    const { type: _type, classId: _classId, ...patch } = readInput(fd);
    await updateContent(user, id, patch);
  } catch (e) {
    return { error: toMessage(e) };
  }
  redirect(`/c/${id}`);
}

export async function deleteContentAction(id: string): Promise<void> {
  const user = await requireUser();
  await deleteContent(user, id);
  redirect("/kho-cua-toi");
}

export async function reportAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    await reportContent(user, id, String(fd.get("reason") ?? ""));
  } catch (e) {
    if (e instanceof Error && !(e instanceof ForbiddenError) && !(e instanceof NotFoundError)) return { error: e.message };
    return { error: toMessage(e) };
  }
  return { ok: "Đã gửi báo cáo. Cảm ơn bạn." };
}

export async function proposeLanguageAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    await proposeLanguage(user, { code: String(fd.get("code") ?? ""), name: String(fd.get("name") ?? "") });
  } catch (e) {
    return { error: toMessage(e) };
  }
  return { ok: "Đã gửi đề xuất. Quản trị viên sẽ duyệt sớm." };
}
