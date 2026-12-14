import { test, expect } from "@playwright/test";
import { resetDb } from "../helpers/db";

test.beforeEach(async () => { await resetDb(); });

async function register(page: import("@playwright/test").Page, email = "an@ex.com", name = "An Nguyễn") {
  await page.goto("/dang-ky");
  await page.getByLabel("Tên hiển thị").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu").fill("matkhau123");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
}

test("đăng ký → thấy tên mình trên header; đăng xuất → thấy nút Đăng nhập", async ({ page }) => {
  await register(page);
  await expect(page.locator(".header__actions")).toContainText("An Nguyễn");
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page.locator(".header__actions").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
});

test("đăng ký email trùng → báo lỗi tiếng Việt và giữ lại dữ liệu đã nhập", async ({ page }) => {
  await register(page);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await register(page, "an@ex.com", "Tên khác");
  await expect(page.locator(".field__error")).toContainText("Email này đã được đăng ký");
  await expect(page.getByLabel("Tên hiển thị")).toHaveValue("Tên khác");
  await expect(page.getByLabel("Email")).toHaveValue("an@ex.com");
});

test("mật khẩu ngắn → lỗi gắn với ô mật khẩu", async ({ page }) => {
  await page.goto("/dang-ky");
  await page.getByLabel("Tên hiển thị").fill("An");
  await page.getByLabel("Email").fill("an@ex.com");
  await page.getByLabel("Mật khẩu").fill("123");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.locator(".field__error")).toContainText("ít nhất 8 ký tự");
});

test("đăng nhập sai → thông báo chung", async ({ page }) => {
  await register(page);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.goto("/dang-nhap");
  await page.getByLabel("Email").fill("an@ex.com");
  await page.getByLabel("Mật khẩu").fill("saisaisai");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.locator(".field__error")).toContainText("Email hoặc mật khẩu không đúng");
});

test("đăng nhập đúng → vào được trang chủ với tên mình", async ({ page }) => {
  await register(page);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.goto("/dang-nhap");
  await page.getByLabel("Email").fill("an@ex.com");
  await page.getByLabel("Mật khẩu").fill("matkhau123");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.locator(".header__actions")).toContainText("An Nguyễn");
});
