import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";

async function seedBasics() {
  const user = await prisma.user.create({
    data: { email: "a@ex.com", passwordHash: "x", displayName: "A" },
  });
  const lang = await prisma.language.create({
    data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" },
  });
  return { user, lang };
}

describe("schema", () => {
  beforeEach(resetDb);

  it("lưu và đọc lại Unicode nguyên vẹn", async () => {
    const { user, lang } = await seedBasics();
    const title = "日本語 العربية 🙂 ภาษาไทย";
    const c = await prisma.content.create({
      data: { type: "POST", title, body: title, languageId: lang.id, authorId: user.id, visibility: "PUBLIC", status: "PUBLISHED" },
    });
    const back = await prisma.content.findUniqueOrThrow({ where: { id: c.id } });
    expect(back.title).toBe(title);
    expect(back.body).toBe(title);
  });

  it("không tạo được hai Report cùng (contentId, reporterId)", async () => {
    const { user, lang } = await seedBasics();
    const c = await prisma.content.create({
      data: { type: "POST", title: "t", languageId: lang.id, authorId: user.id, visibility: "PUBLIC", status: "PUBLISHED" },
    });
    const data = { contentId: c.id, reporterId: user.id, reason: "spam" };
    await prisma.report.create({ data });
    await expect(prisma.report.create({ data })).rejects.toThrow();
  });
});
