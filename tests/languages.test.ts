import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser } from "@/server/auth/register";
import { listLanguages, proposeLanguage, approveLanguage, seedLanguages, LanguageError } from "@/server/languages";
import { ForbiddenError } from "@/server/errors";

async function mkUser(email: string, role: "USER" | "ADMIN" = "USER") {
  const u = await registerUser({ email, password: "matkhau123", displayName: "U" });
  return role === "ADMIN" ? prisma.user.update({ where: { id: u.id }, data: { role } }) : u;
}

describe("languages", () => {
  beforeEach(resetDb);

  it("ngôn ngữ đề xuất không xuất hiện trong listLanguages cho đến khi admin duyệt", async () => {
    const u = await mkUser("u@ex.com"); const admin = await mkUser("ad@ex.com", "ADMIN");
    const l = await proposeLanguage(u, { code: "vi-x", name: "Tiếng X" });
    expect((await listLanguages()).map((x) => x.code)).not.toContain("vi-x");
    await approveLanguage(admin, l.id);
    expect((await listLanguages()).map((x) => x.code)).toContain("vi-x");
  });

  it("người thường không duyệt được", async () => {
    const u = await mkUser("u@ex.com");
    const l = await proposeLanguage(u, { code: "xx", name: "XX" });
    await expect(approveLanguage(u, l.id)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("mã trùng (khác hoa/thường) bị từ chối", async () => {
    const u = await mkUser("u@ex.com");
    await proposeLanguage(u, { code: "xx", name: "XX" });
    await expect(proposeLanguage(u, { code: "XX", name: "Khác" })).rejects.toBeInstanceOf(LanguageError);
  });

  it("seed chạy hai lần không tạo bản sao và có ít nhất 12 ngôn ngữ", async () => {
    await seedLanguages(); await seedLanguages();
    const all = await listLanguages();
    expect(all.length).toBeGreaterThanOrEqual(12);
    expect(new Set(all.map((l) => l.code)).size).toBe(all.length);
  });
});
