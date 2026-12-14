import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser } from "@/server/auth/register";
import { canView } from "@/server/content/visibility";
import {
  createContent, updateContent, deleteContent, getContent, listPublic, listMine, ContentError,
} from "@/server/content/service";
import { ForbiddenError } from "@/server/errors";

let author: User, other: User, admin: User, lang: Language;
const base = { type: "POST" as const, title: "Tiêu đề", body: "Nội dung", visibility: "PUBLIC" as const };

async function mk(email: string, patch: Partial<User> = {}) {
  const u = await registerUser({ email, password: "matkhau123", displayName: email });
  // tài khoản cũ để không dính bộ lọc tài khoản mới
  return prisma.user.update({ where: { id: u.id }, data: { createdAt: new Date(Date.now() - 7 * 864e5), ...patch } });
}

beforeEach(async () => {
  await resetDb();
  author = await mk("author@ex.com"); other = await mk("other@ex.com");
  admin = await mk("admin@ex.com", { role: "ADMIN" });
  lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
});

const mkContent = (patch: object = {}) => createContent(author, { ...base, languageId: lang.id, ...patch } as never);

describe("canView", () => {
  const c = (o: Partial<{ visibility: string; status: string; authorId: string }>) =>
    ({ authorId: "A", visibility: "PUBLIC", status: "PUBLISHED", ...o }) as never;
  const u = (id: string, role = "USER") => ({ id, role }) as never;

  it("người lạ không xem được PRIVATE; UNLISTED chỉ khi direct", () => {
    expect(canView(c({ visibility: "PRIVATE" }), u("X"), { direct: true })).toBe(false);
    expect(canView(c({ visibility: "UNLISTED" }), u("X"))).toBe(false);
    expect(canView(c({ visibility: "UNLISTED" }), null, { direct: true })).toBe(true);
    expect(canView(c({}), null)).toBe(true);
  });
  it("không xem được PENDING_REVIEW / HIDDEN / REMOVED, trừ tác giả và admin", () => {
    for (const status of ["PENDING_REVIEW", "HIDDEN", "REMOVED"]) {
      expect(canView(c({ status }), u("X"), { direct: true })).toBe(false);
      expect(canView(c({ status }), u("A"))).toBe(true);
      expect(canView(c({ status }), u("Z", "ADMIN"))).toBe(true);
    }
    expect(canView(c({ visibility: "PRIVATE" }), u("A"))).toBe(true);
  });
});

describe("content service", () => {
  it("UNLISTED không xuất hiện trong listPublic nhưng getContent theo link thì thấy", async () => {
    const c = await mkContent({ visibility: "UNLISTED" });
    expect((await listPublic({})).items).toHaveLength(0);
    expect(await getContent(c.id, null)).not.toBeNull();
  });
  it("getContent của PRIVATE với người khác trả null", async () => {
    const c = await mkContent({ visibility: "PRIVATE" });
    expect(await getContent(c.id, other)).toBeNull();
    expect(await getContent(c.id, author)).not.toBeNull();
  });
  it("tiêu đề toàn khoảng trắng bị từ chối", async () => {
    await expect(mkContent({ title: "   " })).rejects.toBeInstanceOf(ContentError);
  });
  it("VOCAB_SET không có từ bị từ chối", async () => {
    await expect(mkContent({ type: "VOCAB_SET", vocabItems: [] })).rejects.toBeInstanceOf(ContentError);
  });
  it("VOCAB_SET lưu từ theo thứ tự", async () => {
    const c = await mkContent({ type: "VOCAB_SET", vocabItems: [{ term: "猫", meaning: "mèo" }, { term: "犬", meaning: "chó" }] });
    const got = await getContent(c.id, author);
    expect(got!.vocabItems.map((v) => v.term)).toEqual(["猫", "犬"]);
  });
  it("nội dung Unicode đăng rồi lấy lại nguyên vẹn", async () => {
    const t = "日本語 العربية 🙂 ภาษาไทย";
    const c = await mkContent({ title: t, body: t });
    const got = await getContent(c.id, author);
    expect(got!.title).toBe(t); expect(got!.body).toBe(t);
  });
  it("người khác không sửa/xóa được bài của tôi, admin xóa được", async () => {
    const c = await mkContent();
    await expect(updateContent(other, c.id, { title: "x" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(deleteContent(other, c.id)).rejects.toBeInstanceOf(ForbiddenError);
    await deleteContent(admin, c.id);
    expect(await prisma.content.count()).toBe(0);
  });
  it("phân trang listPublic: 25 bài, take 10 → 10, 10, 5", async () => {
    for (let i = 0; i < 25; i++) {
      await prisma.content.create({ data: { type: "POST", title: `b${i}`, languageId: lang.id, authorId: author.id, visibility: "PUBLIC", status: "PUBLISHED", createdAt: new Date(Date.now() - i * 1000) } });
    }
    const p1 = await listPublic({ take: 10 });
    const p2 = await listPublic({ take: 10, cursor: p1.nextCursor! });
    const p3 = await listPublic({ take: 10, cursor: p2.nextCursor! });
    expect([p1.items.length, p2.items.length, p3.items.length]).toEqual([10, 10, 5]);
    expect(p1.nextCursor).not.toBeNull(); expect(p3.nextCursor).toBeNull();
    const ids = [...p1.items, ...p2.items, ...p3.items].map((x) => x.id);
    expect(new Set(ids).size).toBe(25);
  });
  it("ngôn ngữ PROPOSED không dùng để đăng được", async () => {
    const p = await prisma.language.create({ data: { code: "zz", name: "ZZ", status: "PROPOSED" } });
    await expect(mkContent({ languageId: p.id })).rejects.toBeInstanceOf(ContentError);
  });
  it("người dùng BANNED không đăng được", async () => {
    const b = await mk("b@ex.com", { status: "BANNED" });
    await expect(createContent(b, { ...base, languageId: lang.id })).rejects.toBeInstanceOf(ContentError);
  });
  it("listMine trả mọi visibility của tôi", async () => {
    await mkContent({ visibility: "PRIVATE" }); await mkContent({ visibility: "UNLISTED" });
    expect(await listMine(author)).toHaveLength(2);
    expect(await listMine(other)).toHaveLength(0);
  });
});
