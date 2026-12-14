"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, clearSessionCookie, destroySession, setSessionCookie } from "@/server/auth/session";
import { AuthError, login, registerUser } from "@/server/auth/register";
import { safeNext } from "@/server/auth/next";

export async function logoutAction(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await destroySession(token);
  await clearSessionCookie();
  redirect("/");
}


export type AuthFormState = {
  error?: string;
  field?: string;
  values?: { email?: string; displayName?: string };
};

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  const displayName = String(formData.get("displayName") ?? "");
  const password = String(formData.get("password") ?? "");
  try {
    const user = await registerUser({ email, password, displayName });
    const { token } = await login(user.email, password);
    await setSessionCookie(token);
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message, field: e.field, values: { email, displayName } };
    throw e;
  }
  redirect(safeNext(String(formData.get("next") ?? "")));
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  try {
    const { token } = await login(email, String(formData.get("password") ?? ""));
    await setSessionCookie(token);
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message, values: { email } };
    throw e;
  }
  redirect(safeNext(String(formData.get("next") ?? "")));
}
