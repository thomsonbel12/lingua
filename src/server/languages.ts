import type { Language, User } from "@prisma/client";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError } from "@/server/errors";

export class LanguageError extends Error {
  constructor(public code: "DUPLICATE" | "INVALID_INPUT", message: string) {
    super(message);
  }
}

export const DEFAULT_LANGUAGES: [code: string, name: string][] = [
  ["en", "Tiếng Anh"], ["ja", "Tiếng Nhật"], ["ko", "Tiếng Hàn"], ["zh", "Tiếng Trung"],
  ["fr", "Tiếng Pháp"], ["de", "Tiếng Đức"], ["es", "Tiếng Tây Ban Nha"], ["ru", "Tiếng Nga"],
  ["th", "Tiếng Thái"], ["ar", "Tiếng Ả Rập"], ["it", "Tiếng Ý"], ["pt", "Tiếng Bồ Đào Nha"],
  ["vi", "Tiếng Việt"], ["id", "Tiếng Indonesia"], ["hi", "Tiếng Hindi"],
];

export function listLanguages(): Promise<Language[]> {
  return prisma.language.findMany({ where: { status: "APPROVED" }, orderBy: { name: "asc" } });
}

export async function proposeLanguage(user: User, input: { code: string; name: string }): Promise<Language> {
  const code = input.code.trim().toLowerCase();
  const name = input.name.trim();
  if (!/^[a-z]{2,3}(-[a-z0-9]{1,8})*$/.test(code) || !name || name.length > 60) {
    throw new LanguageError("INVALID_INPUT", "Mã hoặc tên ngôn ngữ không hợp lệ");
  }
  if (await prisma.language.findUnique({ where: { code } })) {
    throw new LanguageError("DUPLICATE", "Ngôn ngữ này đã tồn tại");
  }
  return prisma.language.create({ data: { code, name, status: "PROPOSED", proposedById: user.id } });
}

export async function approveLanguage(admin: User, id: string): Promise<Language> {
  if (admin.role !== "ADMIN") throw new ForbiddenError();
  const lang = await prisma.language.findUnique({ where: { id } });
  if (!lang) throw new NotFoundError("Không tìm thấy ngôn ngữ");
  return prisma.language.update({ where: { id }, data: { status: "APPROVED" } });
}

export async function seedLanguages(): Promise<void> {
  for (const [code, name] of DEFAULT_LANGUAGES) {
    await prisma.language.upsert({ where: { code }, update: {}, create: { code, name, status: "APPROVED" } });
  }
}
