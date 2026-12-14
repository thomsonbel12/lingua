import { test, expect, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeClass, classPost } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("khách xem lớp public thấy tài liệu nhưng phải đăng nhập để tham gia", async ({ page }) => {
  const o = await makeUser("o@ex.com"); const cls = await makeClass(o.id, { name: "Lớp mở" });
  await classPost(o.id, cls.id, "Bài đầu tiên của lớp");
  await page.goto(`/lop/${cls.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Lớp mở");
  await expect(page.getByRole("heading", { name: "Bài đầu tiên của lớp" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Đăng nhập để tham gia" })).toBeVisible();
});

test("tham gia rồi rời lớp public", async ({ page, context }) => {
  const o = await makeUser("o@ex.com"); const u = await makeUser("u@ex.com");
  const cls = await makeClass(o.id); await signIn(context, u.id);
  await page.goto(`/lop/${cls.id}`); await page.waitForLoadState("networkidle");
  await expect(page.getByText("1 thành viên")).toBeVisible();
  await page.getByRole("button", { name: "Tham gia lớp" }).click();
  await expect(page.getByRole("button", { name: "Rời lớp" })).toBeVisible();
  await expect(page.getByText("2 thành viên")).toBeVisible();
  await page.getByRole("button", { name: "Rời lớp" }).click();
  await expect(page.getByRole("button", { name: "Tham gia lớp" })).toBeVisible();
  expect(await prisma.classMember.count({ where: { classId: cls.id, userId: u.id } })).toBe(0);
});

test("chủ lớp đăng tài liệu qua /viet?lop= (không có ô ngôn ngữ và quyền xem)", async ({ page, context }) => {
  const o = await makeUser("o@ex.com"); const cls = await makeClass(o.id, { name: "Lớp N5" }); await signIn(context, o.id);
  await page.goto(`/lop/${cls.id}`);
  await page.getByRole("link", { name: "Đăng tài liệu" }).click();
  await expect(page).toHaveURL(new RegExp(`/viet\\?lop=${cls.id}`));
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("Đăng vào lớp Lớp N5")).toBeVisible();
  await expect(page.getByLabel("Ngôn ngữ", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Ai xem được")).toHaveCount(0);
  await page.getByLabel("Loại", { exact: true }).selectOption({ label: "Bài viết" });
  await page.getByLabel("Tiêu đề").fill("Tài liệu tuần 1");
  await page.getByRole("button", { name: "Đăng bài" }).click();
  await expect(page).toHaveURL(/\/c\/[a-z0-9]+$/);
  await expect(page.getByRole("link", { name: /Về lớp Lớp N5/ })).toBeVisible();
  await page.goto(`/lop/${cls.id}`);
  await expect(page.getByRole("heading", { name: "Tài liệu tuần 1" })).toBeVisible();
  const saved = await prisma.content.findFirstOrThrow(); expect(saved.visibility).toBe("CLASS");
});

test("người không phải chủ lớp mở /viet?lop= và /quan-ly → 404", async ({ page, context }) => {
  const o = await makeUser("o@ex.com"); const m = await makeUser("m@ex.com"); const cls = await makeClass(o.id, { members: [m.id] });
  await signIn(context, m.id);
  for (const p of [`/viet?lop=${cls.id}`, `/lop/${cls.id}/quan-ly`]) {
    await page.goto(p); await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
  }
});

test("chủ lớp sửa tên lớp rồi xóa lớp có xác nhận", async ({ page, context }) => {
  const o = await makeUser("o@ex.com"); const cls = await makeClass(o.id, { name: "Tên cũ" }); await classPost(o.id, cls.id, "Bài trong lớp");
  await signIn(context, o.id);
  await page.goto(`/lop/${cls.id}`); await page.getByRole("link", { name: "Quản lý lớp" }).click();
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Tên lớp").fill("Tên mới");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Đã lưu")).toBeVisible();
  await page.goto(`/lop/${cls.id}`); await expect(page.getByRole("heading", { level: 1 })).toContainText("Tên mới");
  await page.goto(`/lop/${cls.id}/quan-ly`); await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Xóa lớp" }).click();
  await page.getByRole("button", { name: "Xác nhận xóa lớp" }).click();
  await expect(page).toHaveURL(/\/lop$/);
  await page.goto(`/lop/${cls.id}`); await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
  expect(await prisma.content.count()).toBe(0);
});

test("trang lớp và quản lý không tràn ngang ở 375px", async ({ page, context }) => {
  const o = await makeUser("o@ex.com"); const cls = await makeClass(o.id, { name: "Một lớp có cái tên rất dài để thử xuống dòng trên điện thoại nhỏ", visibility: "PRIVATE" });
  await classPost(o.id, cls.id, "Tài liệu có tiêu đề cũng khá dài để kiểm tra việc xuống dòng"); await signIn(context, o.id);
  await page.setViewportSize({ width: 375, height: 760 });
  for (const p of [`/lop/${cls.id}`, `/lop/${cls.id}/quan-ly`]) { await page.goto(p); await page.waitForLoadState("networkidle"); expect(await noOverflow(page)).toBe(true); }
});
