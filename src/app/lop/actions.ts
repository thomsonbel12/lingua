"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { createClass } from "@/server/classes/service";
import { ContentError } from "@/server/errors";

export type ClassFormState = { error?: string; field?: "name" | "general" };

async function requireUser(next = "/lop") {
  const user = await getCurrentUser();
  if (!user) redirect(`/dang-nhap?next=${encodeURIComponent(next)}`);
  return user;
}

export async function createClassAction(_prev: ClassFormState, fd: FormData): Promise<ClassFormState> {
  const user = await requireUser("/lop/tao");
  let id: string;
  try {
    const cls = await createClass(user, {
      name: String(fd.get("name") ?? ""),
      description: String(fd.get("description") ?? ""),
      languageId: String(fd.get("languageId") ?? ""),
      visibility: fd.get("visibility") === "PRIVATE" ? "PRIVATE" : "PUBLIC",
    });
    id = cls.id;
  } catch (e) {
    if (e instanceof ContentError) return { error: e.message, field: e.code === "INVALID_NAME" || e.code === "BANNED_TEXT" ? "name" : "general" };
    throw e;
  }
  redirect(`/lop/${id}`);
}
