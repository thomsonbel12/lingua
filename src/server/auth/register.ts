import { z } from "zod";
import type { User } from "@prisma/client";
import { prisma } from "@/server/db";
import { hashPassword, verifyPassword } from "./password";
import { createSession } from "./session";

export type AuthErrorCode = "EMAIL_TAKEN" | "INVALID_INPUT" | "INVALID_CREDENTIALS";

export class AuthError extends Error {
  constructor(public code: AuthErrorCode, message: string, public field?: string) {
    super(message);
  }
}

const normalizeEmail = (e: string) => e.trim().toLowerCase();

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.string().email("Email không hợp lệ")),
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự").max(200, "Mật khẩu quá dài"),
  displayName: z.string().trim().min(1, "Hãy nhập tên hiển thị").max(60, "Tên hiển thị tối đa 60 ký tự"),
});

export async function registerUser(input: {
  email: string;
  password: string;
  displayName: string;
}): Promise<User> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new AuthError("INVALID_INPUT", issue.message, String(issue.path[0] ?? ""));
  }
  const { email, password, displayName } = parsed.data;
  if (await prisma.user.findUnique({ where: { email } })) {
    throw new AuthError("EMAIL_TAKEN", "Email này đã được đăng ký", "email");
  }
  try {
    return await prisma.user.create({
      data: { email, displayName, passwordHash: await hashPassword(password) },
    });
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "P2002") {
      throw new AuthError("EMAIL_TAKEN", "Email này đã được đăng ký", "email");
    }
    throw e;
  }
}

const BAD_LOGIN = "Email hoặc mật khẩu không đúng";

export async function login(
  email: string,
  password: string,
): Promise<{ user: User; token: string }> {
  const user = await prisma.user.findUnique({ where: { email: normalizeEmail(email) } });
  const ok = user
    ? await verifyPassword(user.passwordHash, password)
    : (await verifyPassword("$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", password), false);
  if (!user || !ok || user.status === "BANNED") {
    throw new AuthError("INVALID_CREDENTIALS", BAD_LOGIN);
  }
  return { user, token: await createSession(user.id) };
}
