import { describe, it, expect, beforeEach } from "vitest";
import { createHash } from "node:crypto";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser, login, AuthError } from "@/server/auth/register";
import { createSession, getUserByToken, destroySession } from "@/server/auth/session";
import { hashPassword, verifyPassword } from "@/server/auth/password";

const good = { email: "a@ex.com", password: "matkhau123", displayName: "An" };

describe("auth", () => {
  beforeEach(resetDb);

  it("đăng ký chuẩn hóa email về chữ thường và bỏ khoảng trắng", async () => {
    const u = await registerUser({ ...good, email: " A@Ex.com " });
    expect(u.email).toBe("a@ex.com");
  });

  it("email trùng khác hoa/thường bị từ chối", async () => {
    await registerUser(good);
    await expect(registerUser({ ...good, email: "A@EX.com" })).rejects.toMatchObject({ code: "EMAIL_TAKEN" });
  });

  it("mật khẩu dưới 8 ký tự bị từ chối", async () => {
    await expect(registerUser({ ...good, password: "short" })).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("mật khẩu không lưu dạng thô", async () => {
    const u = await registerUser(good);
    expect(u.passwordHash).not.toContain(good.password);
    expect(u.passwordHash.startsWith("$argon2")).toBe(true);
    expect(await verifyPassword(u.passwordHash, good.password)).toBe(true);
    expect(await verifyPassword(await hashPassword("x12345678"), "sai")).toBe(false);
  });

  it("đăng nhập sai email và sai mật khẩu cho cùng một thông báo", async () => {
    await registerUser(good);
    const e1 = await login("khong@ex.com", "matkhau123").catch((e) => e);
    const e2 = await login("a@ex.com", "saisaisai").catch((e) => e);
    expect(e1).toBeInstanceOf(AuthError);
    expect(e1.code).toBe("INVALID_CREDENTIALS");
    expect(e2.message).toBe(e1.message);
  });

  it("đăng nhập đúng trả user và token", async () => {
    await registerUser(good);
    const { user, token } = await login(" A@ex.com", "matkhau123");
    expect(user.email).toBe("a@ex.com");
    expect((await getUserByToken(token))?.id).toBe(user.id);
  });

  it("phiên: sau destroySession trả null, phiên hết hạn trả null, chỉ lưu tokenHash", async () => {
    const u = await registerUser(good);
    const token = await createSession(u.id);
    const row = await prisma.session.findFirstOrThrow();
    expect(row.tokenHash).toBe(createHash("sha256").update(token).digest("hex"));
    expect(row.tokenHash).not.toBe(token);
    await destroySession(token);
    expect(await getUserByToken(token)).toBeNull();
    const t2 = await createSession(u.id);
    await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await getUserByToken(t2)).toBeNull();
  });

  it("người dùng BANNED không đăng nhập được", async () => {
    const u = await registerUser(good);
    await prisma.user.update({ where: { id: u.id }, data: { status: "BANNED" } });
    await expect(login(good.email, good.password)).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
  });
});
