import { test, expect } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

test("admin bật rồi tắt gói cho một người dùng", async ({ page, context }) => {
  const admin = await makeUser("ad@ex.com", { admin: true }); const u = await makeUser("u@ex.com", { name: "Cô Lan" });
  await signIn(context, admin.id);
  await page.goto("/quan-tri/nguoi-dung");
  const row = page.getByRole("row", { name: /Cô Lan/ });
  await expect(row).toContainText("Chưa có gói");
  await row.getByRole("button", { name: "Bật gói cho Cô Lan" }).click();
  await expect(row).toContainText("Có thể tạo lớp private");
  expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).canCreatePrivateClass).toBe(true);
  await row.getByRole("button", { name: "Tắt gói cho Cô Lan" }).click();
  await expect(row).toContainText("Chưa có gói");
  expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).canCreatePrivateClass).toBe(false);
});

test("người thường không thao tác được trang quản trị", async ({ page, context }) => {
  const u = await makeUser("u@ex.com"); await signIn(context, u.id);
  await page.goto("/quan-tri/nguoi-dung");
  await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
});
