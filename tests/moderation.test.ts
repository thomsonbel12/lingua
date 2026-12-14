import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser } from "@/server/auth/register";
import { createContent, updateContent, listPublic, listMine } from "@/server/content/service";
import { RateLimitError } from "@/server/moderation/rateLimit";

let lang: Language;
const OLD = () => new Date(Date.now() - 7 * 864e5);
async function mk(email: string, o: { old?: boolean; status?: "ACTIVE" | "RESTRICTED" } = {}): Promise<User> {
  const u = await registerUser({ email, password: "matkhau123", displayName: email });
  return prisma.user.update({ where: { id: u.id }, data: { ...(o.old ? { createdAt: OLD() } : {}), status: o.status ?? "ACTIVE" } });
}
const post = (u: User, o: object = {}) =>
  createContent(u, { type: "POST", title: "Tiêu đề " + Math.random(), body: "Xin chào " + Math.random(), languageId: lang.id, visibility: "PUBLIC", ...o });

beforeEach(async () => {
  await resetDb();
  lang = await prisma.language.create({ data: { code: "en", name: "Tiếng Anh", status: "APPROVED" } });
});

describe("moderation", () => {
  it("từ cấm bị giữ lại, không phân biệt hoa/thường", async () => {
    const u = await mk("a@ex.com", { old: true });
    const c = await post(u, { body: "mua VIAGRA giá rẻ" });
    expect(c.status).toBe("PENDING_REVIEW");
  });

  it("tài khoản mới đăng link → giữ; tài khoản cũ 1 link → đăng; 4 link → giữ", async () => {
    const fresh = await mk("n@ex.com"); const old = await mk("o@ex.com", { old: true });
    expect((await post(fresh, { body: "xem https://a.com" })).status).toBe("PENDING_REVIEW");
    expect((await post(old, { body: "xem https://a.com" })).status).toBe("PUBLISHED");
    expect((await post(old, { body: "http://a.com http://b.com http://c.com http://d.com" })).status).toBe("PENDING_REVIEW");
  });

  it("nội dung trùng lặp trong 24 giờ bị giữ", async () => {
    const a = await mk("a@ex.com", { old: true }); const b = await mk("b@ex.com", { old: true });
    const first = await post(a, { title: "Học Kanji", body: "Nội dung  y hệt" });
    expect(first.status).toBe("PUBLISHED");
    const dup = await post(b, { title: "học kanji", body: "nội dung y hệt" });
    expect(dup.status).toBe("PENDING_REVIEW");
  });

  it("PRIVATE và UNLISTED không bị lọc dù chứa từ cấm hoặc link", async () => {
    const u = await mk("n@ex.com");
    expect((await post(u, { visibility: "PRIVATE", body: "viagra https://a.com" })).status).toBe("PUBLISHED");
    expect((await post(u, { visibility: "UNLISTED", body: "viagra" })).status).toBe("PUBLISHED");
  });

  it("tài khoản RESTRICTED luôn bị giữ", async () => {
    const u = await mk("r@ex.com", { old: true, status: "RESTRICTED" });
    expect((await post(u)).status).toBe("PENDING_REVIEW");
  });

  it("tài khoản mới đăng bài thứ 4 trong một giờ → RateLimitError; tài khoản cũ đến 20 thì bài 21 bị chặn", async () => {
    const fresh = await mk("n@ex.com"); const old = await mk("o@ex.com", { old: true });
    for (let i = 0; i < 3; i++) await post(fresh, { visibility: "PRIVATE" });
    await expect(post(fresh, { visibility: "PRIVATE" })).rejects.toBeInstanceOf(RateLimitError);
    for (let i = 0; i < 20; i++) await post(old, { visibility: "PRIVATE" });
    await expect(post(old, { visibility: "PRIVATE" })).rejects.toBeInstanceOf(RateLimitError);
  });

  it("đổi PRIVATE → PUBLIC chạy lại kiểm duyệt", async () => {
    const u = await mk("a@ex.com", { old: true });
    const c = await post(u, { visibility: "PRIVATE", body: "viagra" });
    expect(c.status).toBe("PUBLISHED");
    const up = await updateContent(u, c.id, { visibility: "PUBLIC" });
    expect(up.status).toBe("PENDING_REVIEW");
  });

  it("nội dung bị giữ không xuất hiện trong listPublic nhưng có trong listMine", async () => {
    const u = await mk("a@ex.com", { old: true });
    await post(u, { body: "viagra" });
    expect((await listPublic({})).items).toHaveLength(0);
    expect(await listMine(u)).toHaveLength(1);
  });
});
