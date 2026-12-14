import { test, expect, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeClass, makeExam, makeVocabSet } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });
const NOT_FOUND = "Không tìm thấy trang này";

async function assign(page: Page, classId: string, title: string, due?: string) {
  await page.goto(`/lop/${classId}`); await page.waitForLoadState("networkidle");
  await page.getByLabel("Chọn bài để giao").selectOption({ label: title });
  if (due) await page.getByLabel("Hạn nộp (không bắt buộc)").fill(due);
  await page.getByRole("button", { name: "Giao bài" }).click();
  await expect(page.locator(".assign-list").getByText(title)).toBeVisible();
}
async function doExam(page: Page, url: string) {
  await page.goto(url);
  await page.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  await expect(page).toHaveURL(/\/thi\/[a-z0-9]+$/); await page.waitForLoadState("networkidle");
  await page.getByRole("radio", { name: "Bốn" }).check();
  await page.getByLabel("Trả lời câu 2").fill("猫");
  await page.getByRole("radio", { name: "Đúng" }).check();
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page.getByTestId("score")).toHaveText("4/4");
}

test("giao đề trong lớp → thành viên làm → chủ lớp thấy kết quả; thành viên không xem được bảng kết quả", async ({ page, context, browser }) => {
  const o = await makeUser("o@ex.com"); const m = await makeUser("m@ex.com", { name: "Bạn Minh" }); const h = await makeUser("h@ex.com", { name: "Bạn Hoa" });
  const cls = await makeClass(o.id, { visibility: "PRIVATE", members: [m.id, h.id] });
  const exam = await makeExam(o.id, { title: "Đề tuần 1", classId: cls.id });
  await signIn(context, o.id);
  await assign(page, cls.id, "Đề tuần 1", "2030-01-01T08:00");
  await expect(page.getByRole("region", { name: "Bài được giao" })).toContainText("Hạn:");

  const mctx = await browser.newContext(); await signIn(mctx, m.id); const mp = await mctx.newPage();
  await mp.goto(`http://localhost:3100/lop/${cls.id}`);
  await mp.getByRole("region", { name: "Bài được giao" }).getByRole("link", { name: "Đề tuần 1" }).click();
  await expect(mp).toHaveURL(`http://localhost:3100/c/${exam.id}`);
  await expect(mp.getByRole("link", { name: /Về lớp/ })).toBeVisible();
  await doExam(mp, `http://localhost:3100/c/${exam.id}`);

  await page.goto(`/lop/${cls.id}`);
  await page.getByRole("link", { name: "Xem kết quả" }).click();
  const row = (n: string) => page.getByRole("row", { name: new RegExp(n) });
  await expect(row("Bạn Minh")).toContainText("4/4"); await expect(row("Bạn Hoa")).toContainText("Chưa làm");
  const url = page.url();
  await mp.goto(url); await expect(mp.getByText(NOT_FOUND)).toBeVisible();
  await mctx.close();
});

test("giao đề PRIVATE cá nhân: thành viên làm được, người ngoài 404; bỏ giao thì thành viên mất quyền", async ({ page, context, browser }) => {
  const o = await makeUser("o@ex.com"); const m = await makeUser("m@ex.com"); const x = await makeUser("x@ex.com");
  const cls = await makeClass(o.id, { visibility: "PRIVATE", members: [m.id] });
  const exam = await makeExam(o.id, { title: "Đề riêng", visibility: "PRIVATE" });
  await signIn(context, o.id); await assign(page, cls.id, "Đề riêng");
  const mctx = await browser.newContext(); await signIn(mctx, m.id); const mp = await mctx.newPage();
  await mp.goto(`http://localhost:3100/c/${exam.id}`);
  await expect(mp.getByText("Được giao trong lớp")).toBeVisible();
  await doExam(mp, `http://localhost:3100/c/${exam.id}`);
  const xctx = await browser.newContext(); await signIn(xctx, x.id); const xp = await xctx.newPage();
  await xp.goto(`http://localhost:3100/c/${exam.id}`); await expect(xp.getByText(NOT_FOUND)).toBeVisible();
  await page.getByRole("button", { name: "Bỏ giao Đề riêng" }).click();
  await expect(page.locator(".assign-list").getByText("Đề riêng")).toHaveCount(0);
  await mp.goto(`http://localhost:3100/c/${exam.id}`); await expect(mp.getByText(NOT_FOUND)).toBeVisible();
  await mctx.close(); await xctx.close();
});

test("giả mạo form giao bài bằng đề PRIVATE của người khác → bị từ chối, không có dòng giao nào", async ({ page, context }) => {
  const o = await makeUser("o@ex.com"); const x = await makeUser("x@ex.com");
  const cls = await makeClass(o.id); await makeExam(o.id, { title: "Đề của tôi" });
  const stolen = await makeExam(x.id, { title: "Đề bí mật", visibility: "PRIVATE" });
  await signIn(context, o.id); await page.goto(`/lop/${cls.id}`); await page.waitForLoadState("networkidle");
  await page.getByLabel("Chọn bài để giao").evaluate((el, id) => { const s = el as HTMLSelectElement; s.add(new Option("Đề giả", id)); s.value = id; }, stolen.id);
  await page.getByRole("button", { name: "Giao bài" }).click();
  await expect(page.locator(".field__error")).toContainText("Không thể giao nội dung này cho lớp");
  expect(await prisma.assignment.count()).toBe(0);
});

test("bộ từ vựng được giao hiện 'đã học 2/3 từ' sau khi thành viên ôn hai thẻ", async ({ page, context, browser }) => {
  const o = await makeUser("o@ex.com"); const m = await makeUser("m@ex.com", { name: "Bạn Minh" });
  const cls = await makeClass(o.id, { members: [m.id] }); const set = await makeVocabSet(o.id, { title: "Bộ động vật" });
  await signIn(context, o.id); await assign(page, cls.id, "Bộ động vật");
  const mctx = await browser.newContext(); await signIn(mctx, m.id); const mp = await mctx.newPage();
  await mp.goto(`http://localhost:3100/c/${set.id}/on-tap`); await mp.waitForLoadState("networkidle");
  for (let i = 0; i < 2; i++) { await mp.keyboard.press("Space"); await mp.keyboard.press("2"); }
  await expect.poll(() => prisma.vocabProgress.count()).toBe(2);
  await page.getByRole("link", { name: "Xem kết quả" }).click();
  await expect(page.getByRole("row", { name: /Bạn Minh/ })).toContainText("đã học 2/3 từ");
  await mctx.close();
});

test("trang lớp có bài giao và trang kết quả không tràn ngang ở 375px", async ({ page, context }) => {
  const o = await makeUser("o@ex.com"); const m = await makeUser("m@ex.com", { name: "Một thành viên có tên rất dài để thử xuống dòng" });
  const cls = await makeClass(o.id, { members: [m.id] }); await makeExam(o.id, { title: "Một đề có tiêu đề dài để thử việc xuống dòng trên điện thoại" });
  await signIn(context, o.id); await assign(page, cls.id, "Một đề có tiêu đề dài để thử việc xuống dòng trên điện thoại");
  await page.setViewportSize({ width: 375, height: 760 });
  await page.reload(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Xem kết quả" }).click(); await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
