import { test, expect, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeRankedExam, rankAttempt } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const OLD = new Date(Date.now() - 20 * 864e5);

async function world() {
  const author = await makeUser("author@ex.com", { name: "Tác giả" });
  const ja = await makeRankedExam(author.id, { code: "ja", title: "Đề tiếng Nhật" });
  const ko = await makeRankedExam(author.id, { code: "ko", title: "Đề tiếng Hàn" });
  const users = [];
  for (const [i, name] of ["Lan", "Bình", "Cúc", "Dũng"].entries()) {
    const u = await makeUser(`u${i}@ex.com`, { name });
    users.push(u);
    await rankAttempt(u.id, ja.id, 5 - i, { submittedAt: OLD }); // 25, 20, 15, 10 điểm, nộp từ lâu
  }
  return { author, ja, ko, users };
}

test("bảng mọi thời gian: đúng thứ tự, ba hạng đầu ghi bằng chữ, khách xem được", async ({ page }) => {
  await world();
  await page.goto("/xep-hang?ky=moi-luc");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Xếp hạng");
  const podium = page.getByRole("list", { name: "Ba người dẫn đầu" });
  await expect(podium).toContainText("Hạng 1"); await expect(podium).toContainText("Hạng 2"); await expect(podium).toContainText("Hạng 3");
  const names = await page.locator("table.lb tbody tr .lb__name a").allTextContents();
  expect(names).toEqual(["Lan", "Bình", "Cúc", "Dũng"]);
  await expect(page.getByRole("columnheader", { name: "Hạng" })).toHaveAttribute("scope", "col");
});

test("người đăng nhập ở hạng 4 thấy dòng 'Bạn' được tô", async ({ page, context }) => {
  const { users } = await world(); await signIn(context, users[3].id);
  await page.goto("/xep-hang?ky=moi-luc");
  const me = page.locator("tr.lb__row--me");
  await expect(me).toContainText("Dũng"); await expect(me).toContainText("Bạn"); await expect(me.locator(".lb__rank")).toHaveText("4");
});

test("tab Tuần này chỉ còn người có hoạt động trong tuần", async ({ page }) => {
  const { ja, users } = await world();
  const fresh = await makeUser("new@ex.com", { name: "Mới" });
  const e2 = await makeRankedExam(users[0].id, { title: "Đề thứ hai" });
  await rankAttempt(fresh.id, e2.id, 4);
  await page.goto("/xep-hang?ky=moi-luc");
  await page.getByRole("link", { name: "Tuần này" }).click();
  await expect(page).toHaveURL(/\/xep-hang$/);
  await expect(page.getByRole("link", { name: "Tuần này" })).toHaveAttribute("aria-current", "true");
  expect(await page.locator("table.lb tbody tr .lb__name a").allTextContents()).toEqual(["Mới"]);
  expect(ja.id).toBeTruthy();
});

test("lọc theo ngôn ngữ; ngôn ngữ lạ cho trạng thái rỗng", async ({ page }) => {
  const { ko, users } = await world();
  await rankAttempt(users[3].id, ko.id, 5, { submittedAt: OLD });
  await page.goto("/xep-hang?ky=moi-luc&ngon-ngu=ko");
  expect(await page.locator("table.lb tbody tr .lb__name a").allTextContents()).toEqual(["Dũng"]);
  await page.goto("/xep-hang?ky=moi-luc&ngon-ngu=zz");
  await expect(page.getByText("Chưa có ai trên bảng")).toBeVisible();
  await expect(page.locator("table.lb")).toHaveCount(0);
});

test("bảng rỗng có trạng thái rỗng thân thiện; người bị khóa không có trên bảng", async ({ page }) => {
  await page.goto("/xep-hang");
  await expect(page.getByText("Chưa có ai trên bảng")).toBeVisible();
  const { users } = await world();
  await prisma.user.update({ where: { id: users[0].id }, data: { status: "BANNED" } });
  await page.goto("/xep-hang?ky=moi-luc");
  expect(await page.locator("table.lb tbody tr .lb__name a").allTextContents()).toEqual(["Bình", "Cúc", "Dũng"]);
});

test("khung 'Điểm được tính thế nào?' mở ra thấy luật", async ({ page }) => {
  await page.goto("/xep-hang");
  await page.getByText("Điểm được tính thế nào?").click();
  await expect(page.getByText("lượt làm tốt nhất", { exact: false })).toBeVisible();
  await expect(page.getByText("50 điểm từ vựng mỗi ngày", { exact: false })).toBeVisible();
});

test("tên dẫn tới trang cá nhân; không tràn ngang ở 375px và mục Xếp hạng có trên điều hướng", async ({ page }) => {
  const { users } = await world();
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/xep-hang?ky=moi-luc");
  expect(await noOverflow(page)).toBe(true);
  await expect(page.getByRole("navigation", { name: "Điều hướng nhanh" }).getByRole("link", { name: "Xếp hạng" })).toBeVisible();
  await page.locator("table.lb tbody tr .lb__name a", { hasText: "Lan" }).click();
  await expect(page).toHaveURL(new RegExp(`/nguoi-dung/${users[0].id}$`));
});
