import type { User } from "@prisma/client";
import { prisma } from "@/server/db";

export class RateLimitError extends Error {
  constructor(message = "Bạn đăng bài quá nhanh, hãy thử lại sau ít phút") {
    super(message);
  }
}

export const NEW_ACCOUNT_HOURS = 24;
const NEW_LIMIT = 3;
const NORMAL_LIMIT = 20;

export const isNewAccount = (u: Pick<User, "createdAt">) =>
  Date.now() - u.createdAt.getTime() < NEW_ACCOUNT_HOURS * 3600 * 1000;

export async function assertWithinRateLimit(user: User): Promise<void> {
  const since = new Date(Date.now() - 3600 * 1000);
  const count = await prisma.content.count({ where: { authorId: user.id, createdAt: { gte: since } } });
  if (count >= (isNewAccount(user) ? NEW_LIMIT : NORMAL_LIMIT)) throw new RateLimitError();
}
