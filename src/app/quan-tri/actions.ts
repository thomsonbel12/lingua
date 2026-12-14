"use server";

import { revalidatePath } from "next/cache";
import type { UserStatus } from "@prisma/client";
import { getCurrentUser } from "@/server/auth/session";
import { decide, setUserStatus } from "@/server/moderation/reports";
import { approveLanguage } from "@/server/languages";
import { ForbiddenError } from "@/server/errors";
import { setPrivateClassAllowed } from "@/server/classes/service";

async function admin() {
  const u = await getCurrentUser();
  if (!u || u.role !== "ADMIN") throw new ForbiddenError();
  return u;
}

export async function decideAction(contentId: string, action: "APPROVE" | "REMOVE"): Promise<void> {
  await decide(await admin(), contentId, action);
  revalidatePath("/quan-tri/hang-cho");
}

export async function approveLanguageAction(id: string): Promise<void> {
  await approveLanguage(await admin(), id);
  revalidatePath("/quan-tri/ngon-ngu");
}

export async function setUserStatusAction(userId: string, status: UserStatus): Promise<void> {
  await setUserStatus(await admin(), userId, status);
  revalidatePath("/quan-tri/nguoi-dung");
}

export async function setPrivateClassAllowedAction(userId: string, allowed: boolean): Promise<void> {
  await setPrivateClassAllowed(await admin(), userId, allowed);
  revalidatePath("/quan-tri/nguoi-dung");
}
