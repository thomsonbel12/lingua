import { test, expect } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeClass, setPlan } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

async function fill(page: import("@playwright/test").Page, name: string) {
  await page.goto("/lop/tao");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Tên lớp").fill(name);
  await page.getByLabel("Ngôn ngữ", { exact: true }).selectOption({ label: "Tiếng Nhật" });
}

test("tạo lớp công khai → tới trang lớp; khách thấy lớp trong danh sách", async ({ page, context, browser }) => {
  const u = await makeUser("a@ex.com"); await signIn(context, u.id);
  await fill(page, "Tiếng Nhật N5");
  await page.getByRole("button", { name: "Tạo lớp" }).click();
  await expect(page).toHaveURL(/\/lop\/(?!tao)[a-z0-9]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tiếng Nhật N5");
  const guest = await browser.newPage();
  await guest.goto("http://localhost:3100/lop");
  await expect(guest.getByRole("heading", { name: "Tiếng Nhật N5" })).toBeVisible();
  await guest.close();
});

test("lớp private không hiện ở danh sách của khách, người ngoài, bộ lọc; có ở 'Lớp của tôi' của chủ lớp và thành viên", async ({ page, context, browser }) => {
  const owner = await makeUser("o@ex.com"); const m = await makeUser("m@ex.com"); const x = await makeUser("x@ex.com");
  await makeClass(owner.id, { name: "Lớp kín", visibility: "PRIVATE", members: [m.id] });
  await makeClass(owner.id, { name: "Lớp mở" });
  const guest = await browser.newPage();
  await guest.goto("http://localhost:3100/lop");
  await expect(guest.getByRole("heading", { name: "Lớp mở" })).toBeVisible();
  await expect(guest.getByText("Lớp kín")).toHaveCount(0);
  await guest.goto("http://localhost:3100/lop?ngon-ngu=ja"); await expect(guest.getByText("Lớp kín")).toHaveCount(0);
  await guest.close();
  await signIn(context, x.id); await page.goto("/lop");
  await expect(page.getByText("Lớp kín")).toHaveCount(0);
  for (const who of [owner, m]) {
    await signIn(context, who.id); await page.goto("/lop");
    await expect(page.getByRole("region", { name: "Lớp của tôi" }).getByText("Lớp kín")).toBeVisible();
  }
});

test("không có gói: lựa chọn riêng tư bị vô hiệu kèm lời giải thích; bật gói thì tạo được lớp private", async ({ page, context }) => {
  const u = await makeUser("a@ex.com"); await signIn(context, u.id);
  await fill(page, "Lớp riêng");
  await expect(page.getByLabel("Riêng tư")).toBeDisabled();
  await expect(page.getByText("Lớp riêng tư cần gói")).toBeVisible();
  await setPlan(u.id, true);
  await page.reload(); await page.waitForLoadState("networkidle");
  await page.getByLabel("Tên lớp").fill("Lớp riêng");
  await page.getByLabel("Riêng tư").check();
  await page.getByRole("button", { name: "Tạo lớp" }).click();
  await expect(page).toHaveURL(/\/lop\/(?!tao)[a-z0-9]+$/);
  expect((await prisma.classroom.findFirstOrThrow()).visibility).toBe("PRIVATE");
});

test("tên lớp trống → lỗi gắn với ô tên, dữ liệu đã nhập còn nguyên", async ({ page, context }) => {
  const u = await makeUser("a@ex.com"); await signIn(context, u.id);
  await fill(page, "   ");
  await page.getByLabel("Mô tả").fill("Mô tả vẫn còn");
  await page.getByRole("button", { name: "Tạo lớp" }).click();
  await expect(page.locator(".field__error")).toContainText("Hãy nhập tên lớp");
  await expect(page.getByLabel("Mô tả")).toHaveValue("Mô tả vẫn còn");
  await expect(page.getByLabel("Ngôn ngữ", { exact: true })).toHaveValue(/.+/);
});

test("khách vào /lop/tao → đăng nhập; 375px không tràn ngang", async ({ page, context }) => {
  await page.goto("/lop/tao"); await expect(page).toHaveURL(/\/dang-nhap/);
  const u = await makeUser("a@ex.com"); await signIn(context, u.id);
  await makeClass(u.id, { name: "Một lớp có cái tên khá là dài để thử xuống dòng trên điện thoại" });
  await page.setViewportSize({ width: 375, height: 760 });
  for (const p of ["/lop", "/lop/tao"]) {
    await page.goto(p); await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
