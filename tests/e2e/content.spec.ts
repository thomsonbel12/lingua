import { test, expect } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

async function fillBasics(page: import("@playwright/test").Page, o: { title: string; type: string; lang?: string; vis?: string; body?: string }) {
  await page.goto("/viet");
  await page.getByLabel("Loại").selectOption({ label: o.type });
  await page.getByLabel("Ngôn ngữ", { exact: true }).selectOption({ label: o.lang ?? "Tiếng Nhật" });
  await page.getByLabel("Ai xem được").selectOption({ label: o.vis ?? "Công khai" });
  await page.getByLabel("Tiêu đề").fill(o.title);
  if (o.body !== undefined) await page.getByLabel("Nội dung").fill(o.body);
}

test("tạo bài học tiếng Nhật công khai → trang /c/<id> hiện đúng tiêu đề và nội dung", async ({ page, context }) => {
  const u = await makeUser("a@ex.com"); await signIn(context, u.id);
  await fillBasics(page, { title: "Chào hỏi 日本語", type: "Bài học", body: "**こんにちは** nghĩa là xin chào" });
  await page.getByRole("button", { name: "Đăng bài" }).click();
  await expect(page).toHaveURL(/\/c\/[a-z0-9]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Chào hỏi 日本語");
  await expect(page.locator(".prose strong")).toHaveText("こんにちは");
});

test("tạo bộ từ vựng 3 từ (thêm, xóa dòng) → hiện bảng từ", async ({ page, context }) => {
  const u = await makeUser("a@ex.com"); await signIn(context, u.id);
  await fillBasics(page, { title: "Động vật", type: "Bộ từ vựng" });
  await page.getByLabel("Từ 1", { exact: true }).fill("猫"); await page.getByLabel("Nghĩa 1").fill("mèo");
  await page.getByRole("button", { name: "Thêm từ" }).click();
  await page.getByLabel("Từ 2", { exact: true }).fill("xóa tôi"); await page.getByLabel("Nghĩa 2").fill("x");
  await page.getByRole("button", { name: "Thêm từ" }).click();
  await page.getByLabel("Từ 3", { exact: true }).fill("犬"); await page.getByLabel("Nghĩa 3").fill("chó");
  await page.getByRole("button", { name: "Xóa từ 2" }).click();
  await page.getByRole("button", { name: "Thêm từ" }).click();
  await page.getByLabel("Từ 3", { exact: true }).fill("鳥"); await page.getByLabel("Nghĩa 3").fill("chim");
  await page.getByRole("button", { name: "Đăng bài" }).click();
  const rows = page.locator("table.vocab tbody tr");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("猫");
  await expect(rows.nth(1)).toContainText("犬");
  await expect(rows.nth(2)).toContainText("鳥");
});

test("PRIVATE: người khác mở → 404; UNLISTED: khách mở bằng link được", async ({ page, context, browser }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: "ja" } });
  const priv = await prisma.content.create({ data: { type: "POST", title: "Riêng", languageId: lang.id, authorId: a.id, visibility: "PRIVATE", status: "PUBLISHED" } });
  const unl = await prisma.content.create({ data: { type: "POST", title: "Qua link", languageId: lang.id, authorId: a.id, visibility: "UNLISTED", status: "PUBLISHED" } });
  await signIn(context, b.id);
  await page.goto(`/c/${priv.id}`);
  await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
  const anon = await browser.newPage();
  await anon.goto(`http://localhost:3100/c/${unl.id}`);
  await expect(anon.getByRole("heading", { level: 1 })).toContainText("Qua link");
  await anon.close();
});

test("bài bị giữ hiện nhãn 'Đang chờ duyệt' cho tác giả, người khác không thấy", async ({ page, context, browser }) => {
  const a = await makeUser("a@ex.com"); await signIn(context, a.id);
  await fillBasics(page, { title: "Có link", type: "Bài viết", body: "mua viagra ở đây" });
  await page.getByRole("button", { name: "Đăng bài" }).click();
  await expect(page.locator(".badge", { hasText: "Đang chờ duyệt" })).toBeVisible();
  const url = page.url();
  const anon = await browser.newPage(); await anon.goto(url);
  await expect(anon.getByText("Không tìm thấy trang này")).toBeVisible();
  await anon.close();
});

test("nút Báo cáo: có với người khác (kèm lý do), không có với tác giả", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: "ja" } });
  const c = await prisma.content.create({ data: { type: "POST", title: "Bài", languageId: lang.id, authorId: a.id, visibility: "PUBLIC", status: "PUBLISHED" } });
  await signIn(context, a.id); await page.goto(`/c/${c.id}`);
  await expect(page.getByText("Báo cáo", { exact: true })).toHaveCount(0);
  await context.clearCookies(); await signIn(context, b.id); await page.goto(`/c/${c.id}`);
  await page.getByText("Báo cáo", { exact: true }).click();
  await page.getByLabel("Lý do").fill("Nội dung sai");
  await page.getByRole("button", { name: "Gửi báo cáo" }).click();
  await expect(page.getByText("Đã gửi báo cáo")).toBeVisible();
  expect(await prisma.report.count()).toBe(1);
});

test("đề xuất ngôn ngữ mới từ trang viết bài", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); await signIn(context, a.id);
  await page.goto("/viet");
  await page.getByText("Không thấy ngôn ngữ của bạn?").click();
  await page.getByLabel("Mã ngôn ngữ").fill("tl");
  await page.getByLabel("Tên ngôn ngữ").fill("Tiếng Tagalog");
  await page.getByRole("button", { name: "Gửi đề xuất" }).click();
  await expect(page.getByText("Đã gửi đề xuất")).toBeVisible();
  expect((await prisma.language.findUniqueOrThrow({ where: { code: "tl" } })).status).toBe("PROPOSED");
});

test("tác giả sửa và xóa bài của mình", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); await signIn(context, a.id);
  await fillBasics(page, { title: "Bản đầu", type: "Bài viết", body: "x" });
  await page.getByRole("button", { name: "Đăng bài" }).click();
  await page.getByRole("link", { name: "Sửa" }).click();
  await page.getByLabel("Tiêu đề").fill("Bản sửa");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Bản sửa");
  await page.getByRole("button", { name: "Xóa bài" }).click();
  await expect(page).toHaveURL(/\/kho-cua-toi/);
});
