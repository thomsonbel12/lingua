import type { BrowserContext } from "@playwright/test";
import { prisma } from "../../src/server/db";
import { registerUser } from "../../src/server/auth/register";
import { createSession } from "../../src/server/auth/session";
import { seedLanguages } from "../../src/server/languages";

export async function makeUser(email: string, o: { admin?: boolean; fresh?: boolean; name?: string } = {}) {
  const u = await registerUser({ email, password: "matkhau123", displayName: o.name ?? email.split("@")[0] });
  return prisma.user.update({
    where: { id: u.id },
    data: { role: o.admin ? "ADMIN" : "USER", ...(o.fresh ? {} : { createdAt: new Date(Date.now() - 7 * 864e5) }) },
  });
}

export async function signIn(context: BrowserContext, userId: string) {
  const token = await createSession(userId);
  await context.addCookies([{ name: "session", value: token, url: "http://localhost:3100" }]);
}

export { seedLanguages, prisma };
