import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { ContentError, ForbiddenError, NotFoundError } from "@/server/errors";
import {
  createClass, updateClass, deleteClass, joinPublicClass, joinByInvite, previewInvite, leaveClass, removeMember,
  regenerateInvite, getClassForViewer, listPublicClasses, listMyClasses, listMembers,
} from "@/server/classes/service";

let owner: User, other: User, third: User, lang: Language, lang2: Language;
const mk = (email: string, o: object = {}) =>
  prisma.user.create({ data: { email, passwordHash: "x", displayName: email, createdAt: new Date(Date.now() - 7 * 864e5), ...o } });
const input = (o: object = {}) => ({ name: "Tiếng Nhật N5", description: "", languageId: lang.id, visibility: "PUBLIC" as const, ...o });
const code = (e: unknown) => (e as ContentError).code;
const fails = async (p: Promise<unknown>) => p.then(() => null, (e) => e);

beforeEach(async () => {
  await resetDb();
  lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
  lang2 = await prisma.language.create({ data: { code: "ko", name: "Tiếng Hàn", status: "APPROVED" } });
  owner = await mk("o@ex.com", { canCreatePrivateClass: true });
  other = await mk("x@ex.com"); third = await mk("y@ex.com");
});

describe("tạo lớp", () => {
  it("lớp public: chủ lớp là OWNER, không có mã mời, 1 thành viên", async () => {
    const c = await createClass(owner, input());
    expect(c.inviteCode).toBeNull();
    const v = await getClassForViewer(owner, c.id);
    expect(v?.memberCount).toBe(1); expect(v?.role).toBe("OWNER");
  });

  it("private khi chưa có gói → PLAN_REQUIRED", async () => {
    expect(code(await fails(createClass(other, input({ visibility: "PRIVATE" }))))).toBe("PLAN_REQUIRED");
  });

  it("đọc cờ gói từ cơ sở dữ liệu, không tin đối tượng user cũ", async () => {
    await prisma.user.update({ where: { id: other.id }, data: { canCreatePrivateClass: true } });
    await expect(createClass(other /* cờ cũ: false */, input({ visibility: "PRIVATE" }))).resolves.toBeDefined();
  });

  it("tắt cờ: lớp private cũ vẫn dùng được, tạo mới bị chặn", async () => {
    const c = await createClass(owner, input({ visibility: "PRIVATE" }));
    await prisma.user.update({ where: { id: owner.id }, data: { canCreatePrivateClass: false } });
    expect((await getClassForViewer(owner, c.id))?.id).toBe(c.id);
    const fresh = await regenerateInvite(owner, c.id);
    await expect(joinByInvite(other, fresh)).resolves.toEqual({ classId: c.id });
    expect(code(await fails(createClass(owner, input({ visibility: "PRIVATE" }))))).toBe("PLAN_REQUIRED");
    await expect(createClass(owner, input())).resolves.toBeDefined();
  });

  it("mã mời 22 ký tự base64url và khác nhau giữa các lớp", async () => {
    const a = await createClass(owner, input({ visibility: "PRIVATE" })); const b = await createClass(owner, input({ visibility: "PRIVATE" }));
    expect(a.inviteCode).toMatch(/^[A-Za-z0-9_-]{22}$/); expect(a.inviteCode).not.toBe(b.inviteCode);
  });

  it("tên rỗng hoặc 81 ký tự → INVALID_NAME; mô tả > 1000 → INVALID_NAME", async () => {
    expect(code(await fails(createClass(owner, input({ name: "  " }))))).toBe("INVALID_NAME");
    expect(code(await fails(createClass(owner, input({ name: "a".repeat(81) }))))).toBe("INVALID_NAME");
    expect(code(await fails(createClass(owner, input({ description: "a".repeat(1001) }))))).toBe("INVALID_NAME");
  });

  it("ngôn ngữ chưa duyệt → INVALID_LANGUAGE", async () => {
    const p = await prisma.language.create({ data: { code: "xx", name: "X", status: "PROPOSED" } });
    expect(code(await fails(createClass(owner, input({ languageId: p.id }))))).toBe("INVALID_LANGUAGE");
  });

  it("lớp public có link trong tên → BANNED_TEXT; lớp private cùng tên thì được", async () => {
    expect(code(await fails(createClass(owner, input({ name: "Vào https://spam.example" }))))).toBe("BANNED_TEXT");
    await expect(createClass(owner, input({ name: "Vào https://spam.example", visibility: "PRIVATE" }))).resolves.toBeDefined();
  });

  it("tối đa 10 lớp mỗi người", async () => {
    for (let i = 0; i < 10; i++) await createClass(owner, input({ name: `L${i}` }));
    expect(code(await fails(createClass(owner, input({ name: "L11" }))))).toBe("LIMIT_REACHED");
  });

  it("tài khoản bị hạn chế không tạo được lớp public (tránh spam), lớp private vẫn được", async () => {
    const restricted = await mk("r@ex.com", { status: "RESTRICTED", canCreatePrivateClass: true });
    expect(code(await fails(createClass(restricted, input())))).toBe("RESTRICTED");
    await expect(createClass(restricted, input({ visibility: "PRIVATE" }))).resolves.toBeDefined();
  });

  it("người bị khóa không tạo, không tham gia", async () => {
    const banned = await mk("b@ex.com", { status: "BANNED" });
    expect(code(await fails(createClass(banned, input())))).toBe("BANNED");
    const c = await createClass(owner, input());
    expect(code(await fails(joinPublicClass(banned, c.id)))).toBe("BANNED");
    const p = await createClass(owner, input({ visibility: "PRIVATE" }));
    expect(code(await fails(joinByInvite(banned, p.inviteCode!)))).toBe("BANNED");
  });
});

describe("tham gia và rời lớp", () => {
  it("joinPublicClass hai lần chỉ có một thành viên; vào lớp private → NotFoundError", async () => {
    const c = await createClass(owner, input());
    await joinPublicClass(other, c.id); await joinPublicClass(other, c.id);
    expect(await prisma.classMember.count({ where: { classId: c.id, userId: other.id } })).toBe(1);
    const p = await createClass(owner, input({ visibility: "PRIVATE" }));
    expect(await fails(joinPublicClass(other, p.id))).toBeInstanceOf(NotFoundError);
    expect(await fails(joinPublicClass(other, "khong-co"))).toBeInstanceOf(NotFoundError);
  });

  it("mã đúng vào được; mã sai và mã cũ cùng một thông báo", async () => {
    const c = await createClass(owner, input({ visibility: "PRIVATE" }));
    const old = c.inviteCode!;
    const e1 = await fails(joinByInvite(other, "sai-ma")); expect(code(e1)).toBe("INVALID_INVITE");
    const fresh = await regenerateInvite(owner, c.id);
    expect(fresh).not.toBe(old);
    const e2 = await fails(joinByInvite(other, old));
    expect(code(e2)).toBe("INVALID_INVITE"); expect((e2 as Error).message).toBe((e1 as Error).message);
    await expect(joinByInvite(other, fresh)).resolves.toEqual({ classId: c.id });
    expect(await previewInvite(old)).toBeNull();
    expect(await previewInvite(fresh)).toMatchObject({ id: c.id, name: c.name, memberCount: 2 });
  });

  it("hai joinByInvite đồng thời không tạo trùng, không lỗi", async () => {
    const c = await createClass(owner, input({ visibility: "PRIVATE" }));
    const r = await Promise.allSettled([joinByInvite(other, c.inviteCode!), joinByInvite(other, c.inviteCode!)]);
    expect(r.every((x) => x.status === "fulfilled")).toBe(true);
    expect(await prisma.classMember.count({ where: { classId: c.id, userId: other.id } })).toBe(1);
  });

  it("regenerateInvite chỉ cho chủ lớp private", async () => {
    const p = await createClass(owner, input({ visibility: "PRIVATE" })); const u = await createClass(owner, input());
    expect(await fails(regenerateInvite(other, p.id))).toBeInstanceOf(ForbiddenError);
    expect(code(await fails(regenerateInvite(owner, u.id)))).toBe("NOT_PRIVATE");
  });

  it("leaveClass: thành viên rời được, chủ lớp thì không", async () => {
    const c = await createClass(owner, input()); await joinPublicClass(other, c.id);
    await leaveClass(other, c.id);
    expect((await getClassForViewer(other, c.id))?.role).toBeNull();
    expect(code(await fails(leaveClass(owner, c.id)))).toBe("OWNER_CANNOT_LEAVE");
  });

  it("removeMember: chủ lớp xóa được; người khác bị chặn; không xóa được chính chủ lớp", async () => {
    const c = await createClass(owner, input({ visibility: "PRIVATE" })); await joinByInvite(other, c.inviteCode!);
    expect(await fails(removeMember(third, c.id, other.id))).toBeInstanceOf(ForbiddenError);
    expect(code(await fails(removeMember(owner, c.id, owner.id)))).toBe("OWNER_CANNOT_LEAVE");
    await removeMember(owner, c.id, other.id);
    expect(await getClassForViewer(other, c.id)).toBeNull();
  });
});

describe("xem và liệt kê", () => {
  it("getClassForViewer lớp private: người ngoài/khách null, thành viên không thấy mã, chủ lớp thấy mã", async () => {
    const c = await createClass(owner, input({ visibility: "PRIVATE" })); await joinByInvite(other, c.inviteCode!);
    expect(await getClassForViewer(third, c.id)).toBeNull();
    expect(await getClassForViewer(null, c.id)).toBeNull();
    expect((await getClassForViewer(other, c.id))?.inviteCode).toBeNull();
    expect((await getClassForViewer(owner, c.id))?.inviteCode).toBe(c.inviteCode);
    const admin = await mk("ad@ex.com", { role: "ADMIN" });
    expect((await getClassForViewer(admin, c.id))?.id).toBe(c.id);
  });

  it("lớp public: khách xem được nhưng không thấy mã (không có)", async () => {
    const c = await createClass(owner, input());
    expect((await getClassForViewer(null, c.id))?.memberCount).toBe(1);
  });

  it("listPublicClasses không bao giờ có lớp private, lọc ngôn ngữ, phân trang", async () => {
    await createClass(owner, input({ visibility: "PRIVATE", name: "Riêng" }));
    for (let i = 0; i < 3; i++) await createClass(owner, input({ name: `Nhật ${i}` }));
    await createClass(owner, input({ name: "Hàn", languageId: lang2.id }));
    const all = await listPublicClasses({}); expect(all.items.map((c) => c.name)).not.toContain("Riêng"); expect(all.items).toHaveLength(4);
    const ja = await listPublicClasses({ languageId: lang.id }); expect(ja.items).toHaveLength(3);
    const p1 = await listPublicClasses({ take: 2 }); expect(p1.items).toHaveLength(2); expect(p1.nextCursor).not.toBeNull();
    const p2 = await listPublicClasses({ take: 2, cursor: p1.nextCursor! });
    expect(new Set([...p1.items, ...p2.items].map((c) => c.id)).size).toBe(4); expect(p2.nextCursor).toBeNull();
  });

  it("listMyClasses có cả lớp private đã tham gia", async () => {
    const c = await createClass(owner, input({ visibility: "PRIVATE" })); await joinByInvite(other, c.inviteCode!);
    expect((await listMyClasses(other)).map((x) => x.id)).toEqual([c.id]);
    expect(await listMyClasses(third)).toEqual([]);
  });

  it("listMembers chỉ cho chủ lớp", async () => {
    const c = await createClass(owner, input()); await joinPublicClass(other, c.id);
    expect(await fails(listMembers(other, c.id))).toBeInstanceOf(ForbiddenError);
    const rows = await listMembers(owner, c.id);
    expect(rows.map((r) => r.role).sort()).toEqual(["MEMBER", "OWNER"]);
  });
});

describe("sửa và xóa lớp", () => {
  it("updateClass đổi tên, bỏ qua visibility/ngôn ngữ, người khác bị chặn", async () => {
    const c = await createClass(owner, input());
    const u = await updateClass(owner, c.id, { name: "Tên mới", visibility: "PRIVATE", languageId: lang2.id } as never);
    expect(u.name).toBe("Tên mới"); expect(u.visibility).toBe("PUBLIC"); expect(u.languageId).toBe(lang.id);
    expect(await fails(updateClass(other, c.id, { name: "x" }))).toBeInstanceOf(ForbiddenError);
    expect(await fails(updateClass(owner, "khong-co", { name: "x" }))).toBeInstanceOf(NotFoundError);
  });

  it("deleteClass: người khác bị chặn; chủ lớp xóa kéo theo thành viên và tài liệu", async () => {
    const c = await createClass(owner, input()); await joinPublicClass(other, c.id);
    await prisma.content.create({ data: { type: "POST", title: "T", languageId: lang.id, authorId: owner.id, visibility: "CLASS", status: "PUBLISHED", classId: c.id } });
    expect(await fails(deleteClass(other, c.id))).toBeInstanceOf(ForbiddenError);
    await deleteClass(owner, c.id);
    expect(await prisma.classMember.count()).toBe(0); expect(await prisma.content.count()).toBe(0);
  });
});
