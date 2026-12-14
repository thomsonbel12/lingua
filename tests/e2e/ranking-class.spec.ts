import { test, expect, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeClass, makeRankedExam, rankAttempt } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const names = (page: Page) => page.locator("table.lb tbody tr .lb__name a").allTextContents();

async function privateClass() {
  const owner = await makeUser("owner@ex.com", { name: "Chủ lớp" });
  const a = await makeUser("a@ex.com", { name: "An" }); const b = await makeUser("b@ex.com", { name: "Bảo" });
  const cls = await makeClass(owner.id, { visibility: "PRIVATE", members: [a.id, b.id] });
  const exam = await makeRankedExam(owner.id, { classId: cls.id, questions: 2, title: "Đề của lớp" });
  await rankAttempt(a.id, exam.id, 2, { questions: 2 }); await rankAttempt(b.id, exam.id, 1, { questions: 2 });
  const outside = await makeRankedExam(owner.id, { title: "Đề công khai khác" });
  await rankAttempt(b.id, outside.id, 5);
  return { owner, a, b, cls, exam };
}

test("lớp private: thành viên thấy bảng chỉ có điểm của nội dung lớp", async ({ page, context }) => {
  const { a, cls } = await privateClass(); await signIn(context, a.id);
  await page.goto(`/lop/${cls.id}/xep-hang?ky=moi-luc`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Xếp hạng của lớp");
  expect(await names(page)).toEqual(["An", "Bảo"]); // An 10 điểm, Bảo 5 điểm (đề công khai ngoài lớp không tính)
  await expect(page.locator("tr.lb__row--me")).toContainText("An");
});

test("lớp private: khách và người ngoài nhận 404 và không lộ tên thành viên", async ({ page, context }) => {
  const { cls } = await privateClass();
  await page.goto(`/lop/${cls.id}/xep-hang`);
  await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
  expect(await page.content()).not.toContain("Bảo");
  const out = await makeUser("out@ex.com", { name: "Người ngoài" }); await signIn(context, out.id);
  await page.goto(`/lop/${cls.id}/xep-hang`);
  await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
  expect(await page.content()).not.toContain("Bảo");
});

test("xóa thành viên khỏi lớp thì biến khỏi bảng; lớp có liên kết tới bảng", async ({ page, context }) => {
  const { owner, b, cls } = await privateClass(); await signIn(context, owner.id);
  await page.goto(`/lop/${cls.id}`);
  await page.getByRole("link", { name: "Xếp hạng của lớp" }).click();
  await expect(page).toHaveURL(new RegExp(`/lop/${cls.id}/xep-hang`));
  await page.getByRole("link", { name: "Mọi thời gian" }).click();
  expect(await names(page)).toEqual(["An", "Bảo"]);
  await prisma.classMember.delete({ where: { classId_userId: { classId: cls.id, userId: b.id } } });
  await page.reload();
  expect(await names(page)).toEqual(["An"]);
});

test("lớp public: khách xem được; chủ lớp không có điểm từ đề của mình", async ({ page }) => {
  const owner = await makeUser("o@ex.com", { name: "Chủ" }); const a = await makeUser("a@ex.com", { name: "An" });
  const cls = await makeClass(owner.id, { members: [a.id] });
  const e = await makeRankedExam(owner.id, { classId: cls.id }); await rankAttempt(owner.id, e.id, 5); await rankAttempt(a.id, e.id, 3);
  await page.goto(`/lop/${cls.id}/xep-hang?ky=moi-luc`);
  expect(await names(page)).toEqual(["An"]);
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await noOverflow(page)).toBe(true);
});

test("bảng lớp rỗng có trạng thái rỗng", async ({ page }) => {
  const owner = await makeUser("o@ex.com"); const cls = await makeClass(owner.id);
  await page.goto(`/lop/${cls.id}/xep-hang`);
  await expect(page.getByText("Chưa có ai trên bảng")).toBeVisible();
});

test("trang cá nhân hiện điểm và hạng; người chưa có điểm thấy thông điệp rỗng", async ({ page, context }) => {
  const author = await makeUser("au@ex.com", { name: "Tác giả" });
  const a = await makeUser("a@ex.com", { name: "An" }); const b = await makeUser("b@ex.com", { name: "Bảo" }); const fresh = await makeUser("f@ex.com", { name: "Mới" });
  const e = await makeRankedExam(author.id); await rankAttempt(a.id, e.id, 5); await rankAttempt(b.id, e.id, 3);
  await page.goto(`/nguoi-dung/${b.id}`);
  const block = page.getByRole("region", { name: "Điểm học tập" });
  await expect(block).toContainText("15 điểm"); await expect(block).toContainText("Hạng 2");
  await page.goto(`/nguoi-dung/${fresh.id}`);
  await expect(page.getByText("Chưa có điểm", { exact: true })).toBeVisible();
  await signIn(context, fresh.id);
  await page.goto(`/nguoi-dung/${fresh.id}`);
  await expect(page.getByText("Chưa có điểm. Làm một bộ đề của người khác để bắt đầu.")).toBeVisible();
});
