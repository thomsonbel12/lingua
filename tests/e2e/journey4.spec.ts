import { test, expect, type Page, type Browser } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { seedLanguages, prisma } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

async function newUser(browser: Browser, email: string, name: string) {
  const context = await browser.newContext(); const page = await context.newPage();
  await page.goto("/dang-ky");
  await page.getByLabel("Tên hiển thị").fill(name); await page.getByLabel("Email").fill(email); await page.getByLabel("Mật khẩu").fill("matkhau123");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.locator(".header__actions")).toContainText(name);
  return { context, page };
}

async function startEditor(page: Page, type: string, title: string) {
  await page.goto("/viet"); await page.waitForLoadState("networkidle");
  await page.getByLabel("Loại", { exact: true }).selectOption({ label: type });
  await page.getByLabel("Ngôn ngữ", { exact: true }).selectOption({ label: "Tiếng Nhật" });
  await page.getByLabel("Tiêu đề").fill(title);
}

/** Đăng đề 5 câu trắc nghiệm; đáp án đúng luôn là lựa chọn 2 ("Bốn"). Trả về URL đề. */
async function postExam(page: Page, title: string) {
  await startEditor(page, "Bộ đề thi", title);
  for (let i = 1; i <= 5; i++) {
    if (i > 1) await page.getByRole("button", { name: "Thêm câu hỏi" }).click();
    await page.getByLabel(`Đề bài câu ${i}`).fill(`Hai cộng hai? (${i})`);
    await page.getByLabel(`Nội dung lựa chọn 1 của câu ${i}`).fill("Ba");
    await page.getByLabel(`Nội dung lựa chọn 2 của câu ${i}`).fill("Bốn");
    await page.getByLabel(`Đáp án đúng là lựa chọn 2 của câu ${i}`).check();
  }
  await page.getByRole("button", { name: "Đăng bài" }).click();
  await expect(page).toHaveURL(/\/c\/[a-z0-9]+$/);
  return page.url();
}

/** Làm đề: `wrong` câu đầu chọn "Ba" (sai), còn lại chọn "Bốn". */
async function takeExam(page: Page, url: string, wrong: number) {
  await page.goto(url);
  await page.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  await expect(page).toHaveURL(/\/thi\/[a-z0-9]+$/); await page.waitForLoadState("networkidle");
  for (let i = 0; i < 5; i++) await page.getByRole("radio", { name: i < wrong ? "Ba" : "Bốn" }).nth(i).check();
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page).toHaveURL(/\/ket-qua$/);
}

const board = async (page: Page) => {
  await page.goto("/xep-hang?ky=moi-luc");
  return page.locator("table.lb tbody tr").evaluateAll((rows) => rows.map((r) => ({
    rank: r.querySelector(".lb__rank")?.textContent?.trim(), name: r.querySelector(".lb__name a")?.textContent?.trim(), points: r.querySelector(".lb__points strong")?.textContent?.trim(), detail: r.querySelector(".lb__detail")?.textContent?.trim(),
  })));
};

test("hành trình xếp hạng: đăng đề → làm bài → bảng đúng → đề tự tạo không tính → làm lại → sửa đề → gỡ đề", async ({ browser }) => {
  const lan = await newUser(browser, "lan@ex.com", "Cô Lan");
  const minh = await newUser(browser, "minh@ex.com", "Minh");
  const hoa = await newUser(browser, "hoa@ex.com", "Hoa");

  // Cô Lan: một đề 5 câu và một bộ từ vựng 3 từ
  const examUrl = await postExam(lan.page, "Đề cộng cơ bản");
  const examId = examUrl.split("/").pop()!;
  await startEditor(lan.page, "Bộ từ vựng", "Động vật cơ bản");
  const words: [string, string][] = [["猫", "mèo"], ["犬", "chó"], ["鳥", "chim"]];
  for (let i = 0; i < words.length; i++) {
    if (i > 0) await lan.page.getByRole("button", { name: "Thêm từ" }).click();
    await lan.page.getByLabel(`Từ ${i + 1}`, { exact: true }).fill(words[i][0]);
    await lan.page.getByLabel(`Nghĩa ${i + 1}`).fill(words[i][1]);
  }
  await lan.page.getByRole("button", { name: "Đăng bài" }).click();
  await expect(lan.page).toHaveURL(/\/c\/[a-z0-9]+$/);

  // Minh: 5/5 và ôn 3 thẻ; Hoa: 3/5
  await takeExam(minh.page, examUrl, 0);
  await expect(minh.page.getByTestId("score")).toHaveText("5/5");
  await minh.page.goto("/kham-pha");
  await minh.page.getByRole("link", { name: "Động vật cơ bản" }).first().click();
  await minh.page.getByRole("link", { name: "Học bằng thẻ" }).click(); await minh.page.waitForLoadState("networkidle");
  for (let i = 0; i < 3; i++) { await minh.page.keyboard.press("Space"); await minh.page.keyboard.press("2"); }
  await expect(minh.page.getByRole("heading", { name: "Hôm nay bạn đã ôn 3 thẻ" })).toBeVisible();
  await takeExam(hoa.page, examUrl, 2);
  await expect(hoa.page.getByTestId("score")).toHaveText("3/5");

  // Bảng: Minh 25 + 3 = 28 hạng 1, Hoa 15 hạng 2, cô Lan không có tên
  let rows = await board(lan.page);
  expect(rows.map((r) => [r.rank, r.name, r.points])).toEqual([["1", "Minh", "28"], ["2", "Hoa", "15"]]);
  expect(rows[0].detail).toContain("đề 25"); expect(rows[0].detail).toContain("từ vựng 3");

  // Minh tự tạo đề rồi tự làm đạt tối đa: điểm không đổi
  const ownUrl = await postExam(minh.page, "Đề của Minh");
  await takeExam(minh.page, ownUrl, 0);
  await expect(minh.page.getByTestId("score")).toHaveText("5/5");
  rows = await board(lan.page);
  expect(rows.map((r) => [r.name, r.points])).toEqual([["Minh", "28"], ["Hoa", "15"]]);

  // Hoa làm lại đạt 5/5: phần đề bằng Minh (25), tổng 25 xếp sau 28
  await takeExam(hoa.page, examUrl, 0);
  await expect(hoa.page.getByTestId("score")).toHaveText("5/5");
  rows = await board(lan.page);
  expect(rows.map((r) => [r.rank, r.name, r.points])).toEqual([["1", "Minh", "28"], ["2", "Hoa", "25"]]);

  // Cô Lan sửa đề còn 1 câu: điểm cũ của Minh và Hoa không đổi
  await lan.page.goto(`/c/${examId}/sua`); await lan.page.waitForLoadState("networkidle");
  for (let n = 5; n >= 2; n--) await lan.page.getByRole("button", { name: `Xóa câu ${n}` }).click();
  await lan.page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(lan.page).toHaveURL(`/c/${examId}`);
  rows = await board(lan.page);
  expect(rows.map((r) => [r.name, r.points])).toEqual([["Minh", "28"], ["Hoa", "25"]]);

  // Trang cá nhân của Minh khớp với bảng
  const minhId = (await prisma.user.findFirstOrThrow({ where: { displayName: "Minh" } })).id;
  await lan.page.goto(`/nguoi-dung/${minhId}`);
  const block = lan.page.getByRole("region", { name: "Điểm học tập" });
  await expect(block).toContainText("28 điểm"); await expect(block).toContainText("Hạng 1");

  // Đề bị gỡ: điểm từ đề đó biến khỏi bảng, chỉ còn 3 điểm từ vựng của Minh
  await prisma.content.update({ where: { id: examId }, data: { status: "REMOVED" } });
  rows = await board(lan.page);
  expect(rows.map((r) => [r.rank, r.name, r.points])).toEqual([["1", "Minh", "3"]]);

  await lan.context.close(); await minh.context.close(); await hoa.context.close();
});
