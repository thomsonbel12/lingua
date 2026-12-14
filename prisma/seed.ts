import { prisma } from "../src/server/db";
import { seedLanguages } from "../src/server/languages";
import { hashPassword } from "../src/server/auth/password";

async function main() {
  await seedLanguages();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (!existing) {
      await prisma.user.create({
        data: { email, passwordHash: await hashPassword(password), displayName: "Quản trị viên", role: "ADMIN" },
      });
    }
  }
}

main().finally(() => prisma.$disconnect());
