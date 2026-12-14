import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language, Content } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser, login, AuthError } from "@/server/auth/register";
import { createContent, updateContent, listPublic, listMine, getContent } from "@/server/content/service";
import { reportContent, listReviewQueue, decide, setUserStatus } from "@/server/moderation/reports";
import { ForbiddenError, NotFoundError } from "@/server/errors";

let author: User, admin: User, lang: Language, c: Content;
let reporters: User[];
const old = { createdAt: new Date(Date.now() - 7 * 864e5) };

async function mk(email: string, patch: object = {}) {
  const u = await registerUser({ email, password: "matkhau123", displayName: email });
  return prisma.user.update({ where: { id: u.id }, data: { ...old, ...patch } });
}

beforeEach(async () => {
  await resetDb();
  lang = await prisma.language.create({ data: { code: "en", name: "Tiếng Anh", status: "APPROVED" } });
  author = await mk("author@ex.com"); admin = await mk("admin@ex.com", { role: "ADMIN" });
  reporters = [await mk("r1@ex.com"), await mk("r2@ex.com"), await mk("r3@ex.com")];
  c = await createContent(author, { type: "POST", title: "Bài", body: "ok", languageId: lang.id, visibility: "PUBLIC" });
});

describe("reports", () => {
  it("3 người khác nhau báo cáo → PENDING_REVIEW và biến khỏi listPublic", async () => {
    for (const r of reporters) await reportContent(r, c.id, "spam");
    expect((await prisma.content.findUniqueOrThrow({ where: { id: c.id } })).status).toBe("PENDING_REVIEW");
    expect((await listPublic({})).items).toHaveLength(0);
  });

  it("một người báo cáo 3 lần chỉ tính 1", async () => {
    for (let i = 0; i < 3; i++) await reportContent(reporters[0], c.id, "spam");
    expect(await prisma.report.count()).toBe(1);
    expect((await prisma.content.findUniqueOrThrow({ where: { id: c.id } })).status).toBe("PUBLISHED");
  });

  it("tác giả không tự báo cáo; người không xem được nội dung không báo cáo được", async () => {
    await expect(reportContent(author, c.id, "x")).rejects.toBeInstanceOf(ForbiddenError);
    const priv = await createContent(author, { type: "POST", title: "P", body: "", languageId: lang.id, visibility: "PRIVATE" });
    await expect(reportContent(reporters[0], priv.id, "x")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("lý do rỗng bị từ chối", async () => {
    await expect(reportContent(reporters[0], c.id, "   ")).rejects.toThrow();
  });
});

describe("hàng chờ quản trị", () => {
  it("người thường không xem được hàng chờ / không quyết định được", async () => {
    await expect(listReviewQueue(author)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(decide(author, c.id, "REMOVE")).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("APPROVE → PUBLISHED, xóa báo cáo cũ, báo cáo mới không ẩn lại ngay; REMOVE → REMOVED, tác giả vẫn thấy", async () => {
    for (const r of reporters) await reportContent(r, c.id, "spam");
    expect(await listReviewQueue(admin)).toHaveLength(1);
    await decide(admin, c.id, "APPROVE");
    expect((await prisma.content.findUniqueOrThrow({ where: { id: c.id } })).status).toBe("PUBLISHED");
    expect(await prisma.report.count()).toBe(0);
    await reportContent(reporters[0], c.id, "lại");
    expect((await prisma.content.findUniqueOrThrow({ where: { id: c.id } })).status).toBe("PUBLISHED");
    await decide(admin, c.id, "REMOVE");
    expect((await listMine(author))[0].status).toBe("REMOVED");
    expect(await getContent(c.id, reporters[0])).toBeNull();
  });

  it("tác giả không sửa được bài đã bị gỡ để đăng lại", async () => {
    await decide(admin, c.id, "REMOVE");
    await expect(updateContent(author, c.id, { title: "mới" })).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("khóa user → không đăng được và không đăng nhập được", async () => {
    await setUserStatus(admin, author.id, "BANNED");
    const banned = await prisma.user.findUniqueOrThrow({ where: { id: author.id } });
    await expect(createContent(banned, { type: "POST", title: "x", body: "", languageId: lang.id, visibility: "PUBLIC" })).rejects.toThrow();
    await expect(login("author@ex.com", "matkhau123")).rejects.toBeInstanceOf(AuthError);
    await expect(setUserStatus(author, admin.id, "BANNED")).rejects.toBeInstanceOf(ForbiddenError);
  });
});
