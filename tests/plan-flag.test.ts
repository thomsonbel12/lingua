import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { createClass, setPrivateClassAllowed } from "@/server/classes/service";

const mk = (email: string, o: object = {}) => prisma.user.create({ data: { email, passwordHash: "x", displayName: email, createdAt: new Date(Date.now() - 7 * 864e5), ...o } });
const err = async (p: Promise<unknown>) => p.then(() => null, (e) => e);

describe("cờ gói", () => {
  beforeEach(resetDb);

  it("admin bật → tạo được lớp private; tắt → bị chặn", async () => {
    const lang = await prisma.language.create({ data: { code: "ja", name: "Nhật", status: "APPROVED" } });
    const admin = await mk("ad@ex.com", { role: "ADMIN" }); const u = await mk("u@ex.com");
    const input = { name: "Riêng", description: "", languageId: lang.id, visibility: "PRIVATE" as const };
    expect((await err(createClass(u, input))).code).toBe("PLAN_REQUIRED");
    await setPrivateClassAllowed(admin, u.id, true);
    await expect(createClass(u, input)).resolves.toBeDefined();
    await setPrivateClassAllowed(admin, u.id, false);
    expect((await err(createClass(u, input))).code).toBe("PLAN_REQUIRED");
  });

  it("người thường gọi → ForbiddenError; người dùng không tồn tại → NotFoundError", async () => {
    const admin = await mk("ad@ex.com", { role: "ADMIN" }); const u = await mk("u@ex.com");
    expect(await err(setPrivateClassAllowed(u, u.id, true))).toBeInstanceOf(ForbiddenError);
    expect(await err(setPrivateClassAllowed(admin, "khong-co", true))).toBeInstanceOf(NotFoundError);
  });
});
