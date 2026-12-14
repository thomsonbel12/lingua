import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language, Classroom } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { ContentError, ForbiddenError, NotFoundError } from "@/server/errors";
import { createContent, updateContent, getContent, listPublic, listMine } from "@/server/content/service";
import { BANNED_WORDS } from "@/server/moderation/banned-words";

let owner: User, member: User, outsider: User, ja: Language, ko: Language, priv: Classroom, pub: Classroom;
const mk = (email: string) => prisma.user.create({ data: { email, passwordHash: "x", displayName: email, createdAt: new Date(Date.now() - 7 * 864e5) } });
const cls = (visibility: "PUBLIC" | "PRIVATE") =>
  prisma.classroom.create({ data: { name: visibility, languageId: ja.id, ownerId: owner.id, visibility, inviteCode: visibility === "PRIVATE" ? `c${Math.random()}` : null,
    members: { create: [{ userId: owner.id, role: "OWNER" }, { userId: member.id }] } } });
const post = (o: object = {}) => ({ type: "POST" as const, title: `Bài ${Math.random()}`, body: "nội dung", languageId: ko.id, visibility: "PUBLIC" as const, ...o });
const err = async (p: Promise<unknown>) => p.then(() => null, (e) => e);

beforeEach(async () => {
  await resetDb();
  ja = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
  ko = await prisma.language.create({ data: { code: "ko", name: "Tiếng Hàn", status: "APPROVED" } });
  [owner, member, outsider] = [await mk("o@ex.com"), await mk("m@ex.com"), await mk("x@ex.com")];
  priv = await cls("PRIVATE"); pub = await cls("PUBLIC");
});

describe("đăng tài liệu vào lớp", () => {
  it("lớp private: CLASS, PUBLISHED ngay dù có nhiều link, ngôn ngữ theo lớp; đủ ba loại", async () => {
    const links = "https://a.example https://b.example https://c.example https://d.example https://e.example";
    const p = await createContent(owner, post({ classId: priv.id, body: links }));
    expect(p.visibility).toBe("CLASS"); expect(p.status).toBe("PUBLISHED"); expect(p.languageId).toBe(ja.id); expect(p.classId).toBe(priv.id);
    const v = await createContent(owner, { ...post({ classId: priv.id }), type: "VOCAB_SET", vocabItems: [{ term: "猫", meaning: "mèo" }] });
    const e = await createContent(owner, { ...post({ classId: priv.id }), type: "EXAM", questions: [{ kind: "TRUE_FALSE", prompt: "Đúng?", correct: ["true"] }], timeLimitMinutes: null });
    expect([v.visibility, e.visibility]).toEqual(["CLASS", "CLASS"]);
  });

  it("lớp public: nội dung có từ cấm → PENDING_REVIEW; nội dung sạch → PUBLISHED", async () => {
    const bad = await createContent(owner, post({ classId: pub.id, body: BANNED_WORDS[0] }));
    expect(bad.status).toBe("PENDING_REVIEW");
    expect((await createContent(owner, post({ classId: pub.id }))).status).toBe("PUBLISHED");
  });

  it("thành viên thường, người ngoài → ForbiddenError; lớp không tồn tại → NotFoundError", async () => {
    expect(await err(createContent(member, post({ classId: priv.id })))).toBeInstanceOf(ForbiddenError);
    expect(await err(createContent(outsider, post({ classId: pub.id })))).toBeInstanceOf(ForbiddenError);
    expect(await err(createContent(owner, post({ classId: "khong-co" })))).toBeInstanceOf(NotFoundError);
  });

  it("visibility CLASS không kèm classId → INVALID_VISIBILITY", async () => {
    const e = await err(createContent(owner, post({ visibility: "CLASS" })));
    expect(e).toBeInstanceOf(ContentError); expect(e.code).toBe("INVALID_VISIBILITY");
  });

  it("giả mạo visibility PUBLIC kèm classId vẫn thành CLASS", async () => {
    expect((await createContent(owner, post({ classId: priv.id, visibility: "PUBLIC" }))).visibility).toBe("CLASS");
  });
});

describe("sửa và xem tài liệu lớp", () => {
  it("updateContent không đổi được visibility, ngôn ngữ, classId", async () => {
    const p = await createContent(owner, post({ classId: priv.id }));
    const u = await updateContent(owner, p.id, { visibility: "PUBLIC", languageId: ko.id, classId: pub.id, title: "Tiêu đề mới" });
    expect(u.visibility).toBe("CLASS"); expect(u.languageId).toBe(ja.id); expect(u.classId).toBe(priv.id); expect(u.title).toBe("Tiêu đề mới");
  });

  it("sửa tài liệu lớp public thành nội dung bị cấm → PENDING_REVIEW", async () => {
    const p = await createContent(owner, post({ classId: pub.id }));
    expect((await updateContent(owner, p.id, { body: BANNED_WORDS[0] })).status).toBe("PENDING_REVIEW");
  });

  it("getContent: thành viên thấy (kèm lớp), người ngoài và khách null", async () => {
    const p = await createContent(owner, post({ classId: priv.id }));
    const got = await getContent(p.id, member);
    expect(got?.classroom).toMatchObject({ id: priv.id, visibility: "PRIVATE" });
    expect(await getContent(p.id, outsider)).toBeNull();
    expect(await getContent(p.id, null)).toBeNull();
  });

  it("listPublic không bao giờ có tài liệu lớp; listMine của chủ lớp có", async () => {
    const a = await createContent(owner, post({ classId: priv.id })); const b = await createContent(owner, post({ classId: pub.id }));
    const normal = await createContent(owner, post());
    const ids = (await listPublic({})).items.map((c) => c.id);
    expect(ids).toContain(normal.id); expect(ids).not.toContain(a.id); expect(ids).not.toContain(b.id);
    expect((await listPublic({ authorId: owner.id })).items.map((c) => c.id)).not.toContain(a.id);
    expect((await listMine(owner)).map((c) => c.id)).toEqual(expect.arrayContaining([a.id, b.id, normal.id]));
  });
});

describe("listClassMaterials", () => {
  it("khách và người ngoài lớp public chỉ thấy bài đã duyệt; chủ lớp thấy cả bài chờ duyệt; sắp xếp mới nhất trước", async () => {
    const { listClassMaterials } = await import("@/server/classes/service");
    const a = await createContent(owner, post({ classId: pub.id, title: "Bài A" }));
    const held = await createContent(owner, post({ classId: pub.id, title: "Bài B", body: BANNED_WORDS[0] }));
    const c = await createContent(owner, post({ classId: pub.id, title: "Bài C" }));
    expect((await listClassMaterials(pub.id, null)).map((x) => x.id)).toEqual([c.id, a.id]);
    expect((await listClassMaterials(pub.id, owner)).map((x) => x.id)).toEqual([c.id, held.id, a.id]);
    expect((await listClassMaterials(pub.id, outsider)).map((x) => x.id)).toEqual([c.id, a.id]);
  });
});
