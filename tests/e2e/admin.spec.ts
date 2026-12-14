import { test, expect } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

async function pending(authorId: string, title: string) {
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: "en" } });
  return prisma.content.create({ data: { type: "POST", title, body: "nội dung nghi ngờ", languageId: lang.id, authorId, visibility: "PUBLIC", status: "PENDING_REVIEW" } });
}

test("người thường mở /quan-tri → 404; khách cũng vậy", async ({ page, context }) => {
  const u = await makeUser("u@ex.com");
  await page.goto("/quan-tri"); await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
  await signIn(context, u.id);
  for (const p of ["/quan-tri", "/quan-tri/hang-cho", "/quan-tri/ngon-ngu", "/quan-tri/nguoi-dung"]) {
    await page.goto(p); await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
  }
});

test("admin duyệt bài đang chờ → bài xuất hiện ở khám phá", async ({ page, context }) => {
  const admin = await makeUser("ad@ex.com", { admin: true }); const a = await makeUser("a@ex.com");
  await pending(a.id, "Bài chờ duyệt");
  await signIn(context, admin.id);
  await page.goto("/quan-tri/hang-cho");
  await expect(page.getByRole("heading", { name: "Bài chờ duyệt" })).toBeVisible();
  await page.getByRole("button", { name: "Duyệt" }).click();
  await expect(page.getByText("Hàng chờ trống")).toBeVisible();
  await page.goto("/kham-pha");
  await expect(page.getByRole("heading", { name: "Bài chờ duyệt" })).toBeVisible();
});

test("admin gỡ bài → biến khỏi khám phá, tác giả thấy nhãn 'Đã gỡ'", async ({ page, context }) => {
  const admin = await makeUser("ad@ex.com", { admin: true }); const a = await makeUser("a@ex.com");
  await pending(a.id, "Bài vi phạm");
  await signIn(context, admin.id);
  await page.goto("/quan-tri/hang-cho");
  await page.getByRole("button", { name: "Gỡ bài" }).click();
  await expect(page.getByText("Hàng chờ trống")).toBeVisible();
  await page.goto("/kham-pha"); await expect(page.getByRole("heading", { name: "Bài vi phạm" })).toHaveCount(0);
  await context.clearCookies(); await signIn(context, a.id);
  await page.goto("/kho-cua-toi");
  await expect(page.locator(".card", { hasText: "Bài vi phạm" }).locator(".badge", { hasText: "Đã gỡ" })).toBeVisible();
});

test("admin duyệt ngôn ngữ đề xuất → xuất hiện trong ô chọn ngôn ngữ", async ({ page, context }) => {
  const admin = await makeUser("ad@ex.com", { admin: true }); const a = await makeUser("a@ex.com");
  await prisma.language.create({ data: { code: "tl", name: "Tiếng Tagalog", status: "PROPOSED", proposedById: a.id } });
  await signIn(context, admin.id);
  await page.goto("/viet");
  await expect(page.getByLabel("Ngôn ngữ", { exact: true }).locator("option", { hasText: "Tiếng Tagalog" })).toHaveCount(0);
  await page.goto("/quan-tri/ngon-ngu");
  await page.getByRole("button", { name: "Duyệt" }).click();
  await page.goto("/viet");
  await expect(page.getByLabel("Ngôn ngữ", { exact: true }).locator("option", { hasText: "Tiếng Tagalog" })).toHaveCount(1);
});

test("admin tìm người dùng và khóa → người đó không đăng nhập được", async ({ page, context, browser }) => {
  const admin = await makeUser("ad@ex.com", { admin: true }); await makeUser("spam@ex.com", { name: "Spammer" });
  await signIn(context, admin.id);
  await page.goto("/quan-tri/nguoi-dung?q=spam");
  await expect(page.getByText("spam@ex.com")).toBeVisible();
  await page.getByRole("button", { name: "Khóa" }).click();
  await expect.poll(async () => (await prisma.user.findUniqueOrThrow({ where: { email: "spam@ex.com" } })).status).toBe("BANNED");
  const anon = await browser.newPage(); await anon.goto("http://localhost:3100/dang-nhap");
  await anon.getByLabel("Email").fill("spam@ex.com"); await anon.getByLabel("Mật khẩu").fill("matkhau123");
  await anon.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(anon.locator(".field__error")).toContainText("Email hoặc mật khẩu không đúng");
  await anon.close();
});
