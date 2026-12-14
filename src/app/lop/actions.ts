"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import {
  createClass, deleteClass, getClassForViewer, joinByInvite, joinPublicClass, leaveClass, regenerateInvite, removeMember, updateClass,
} from "@/server/classes/service";
import { assignContent, unassign } from "@/server/classes/assignments";
import { ContentError, ForbiddenError, NotFoundError } from "@/server/errors";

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

export async function joinClassAction(classId: string): Promise<void> {
  const user = await requireUser(`/lop/${classId}`);
  try {
    await joinPublicClass(user, classId);
  } catch (e) {
    if (e instanceof NotFoundError) redirect("/lop");
    throw e;
  }
  revalidatePath(`/lop/${classId}`);
}

export async function leaveClassAction(classId: string): Promise<void> {
  const user = await requireUser(`/lop/${classId}`);
  try {
    await leaveClass(user, classId);
  } catch (e) {
    if (e instanceof ContentError) redirect(`/lop/${classId}`);
    throw e;
  }
  revalidatePath(`/lop/${classId}`);
  // Lớp public: ở lại trang lớp như người ngoài; lớp private: không còn xem được nên về danh sách.
  redirect((await getClassForViewer(user, classId)) ? `/lop/${classId}` : "/lop");
}

export async function joinByInviteAction(code: string): Promise<void> {
  const user = await requireUser(`/moi/${code}`);
  let classId: string;
  try {
    classId = (await joinByInvite(user, code)).classId;
  } catch (e) {
    if (e instanceof ContentError && e.code === "INVALID_INVITE") redirect(`/moi/${code}`);
    throw e;
  }
  redirect(`/lop/${classId}`);
}

export async function removeMemberAction(classId: string, userId: string): Promise<void> {
  const user = await requireUser(`/lop/${classId}/quan-ly`);
  try {
    await removeMember(user, classId, userId);
  } catch (e) {
    if (!(e instanceof ContentError || e instanceof ForbiddenError || e instanceof NotFoundError)) throw e;
  }
  revalidatePath(`/lop/${classId}/quan-ly`);
}

export async function regenerateInviteAction(classId: string): Promise<void> {
  const user = await requireUser(`/lop/${classId}/quan-ly`);
  try {
    await regenerateInvite(user, classId);
  } catch (e) {
    if (!(e instanceof ContentError || e instanceof ForbiddenError || e instanceof NotFoundError)) throw e;
  }
  revalidatePath(`/lop/${classId}/quan-ly`);
}

export type ManageState = { error?: string; ok?: string };

export async function updateClassAction(classId: string, _prev: ManageState, fd: FormData): Promise<ManageState> {
  const user = await requireUser(`/lop/${classId}/quan-ly`);
  try {
    await updateClass(user, classId, { name: String(fd.get("name") ?? ""), description: String(fd.get("description") ?? "") });
  } catch (e) {
    if (e instanceof ContentError || e instanceof ForbiddenError || e instanceof NotFoundError) return { error: e.message };
    throw e;
  }
  revalidatePath(`/lop/${classId}`);
  return { ok: "Đã lưu" };
}

export async function deleteClassAction(classId: string): Promise<void> {
  const user = await requireUser(`/lop/${classId}/quan-ly`);
  try {
    await deleteClass(user, classId);
  } catch (e) {
    if (!(e instanceof ForbiddenError || e instanceof NotFoundError)) throw e;
  }
  redirect("/lop");
}

export type AssignState = { error?: string };

export async function assignAction(classId: string, _prev: AssignState, fd: FormData): Promise<AssignState> {
  const user = await requireUser(`/lop/${classId}`);
  const dueRaw = String(fd.get("dueAt") ?? "").trim();
  const due = dueRaw ? new Date(dueRaw) : null;
  if (due && Number.isNaN(due.getTime())) return { error: "Hạn nộp không hợp lệ" };
  try {
    await assignContent(user, classId, String(fd.get("contentId") ?? ""), due);
  } catch (e) {
    if (e instanceof ContentError || e instanceof ForbiddenError || e instanceof NotFoundError) return { error: e.message };
    throw e;
  }
  revalidatePath(`/lop/${classId}`);
  return {};
}

export async function unassignAction(classId: string, assignmentId: string): Promise<void> {
  const user = await requireUser(`/lop/${classId}`);
  try {
    await unassign(user, classId, assignmentId);
  } catch (e) {
    if (!(e instanceof ForbiddenError || e instanceof NotFoundError)) throw e;
  }
  revalidatePath(`/lop/${classId}`);
}
