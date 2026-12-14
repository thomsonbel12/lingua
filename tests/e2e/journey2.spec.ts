import { test, expect, type Page, type Browser } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { seedLanguages, prisma } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

async function newUser(browser: Browser, email: string, name: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/dang-ky");
  await page.getByLabel("Tên hiển thị").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu").fill("matkhau123");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.locator(".header__actions")).toContainText(name);
  return { context, page };
}

async function startEditor(page: Page, type: string, title: string) {
  await page.goto("/viet");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Loại", { exact: true }).selectOption({ label: type });
  await page.getByLabel("Ngôn ngữ", { exact: true }).selectOption({ label: "Tiếng Nhật" });
  await page.getByLabel("Tiêu đề").fill(title);
}

test("hành trình hai người: tạo bộ từ và đề → học, luyện, thi → sửa đề không đổi kết quả cũ → xóa đề", async ({ browser }) => {
  const A = await newUser(browser, "a@ex.com", "Cô Lan");
  const B = await newUser(browser, "b@ex.com", "Minh");

  // A: bộ từ vựng
  await startEditor(A.page, "Bộ từ vựng", "Động vật cơ bản");
  const words: [string, string][] = [["猫", "mèo"], ["犬", "chó"], ["鳥", "chim"]];
  for (let i = 0; i < words.length; i++) {
    if (i > 0) await A.page.getByRole("button", { name: "Thêm từ" }).click();
    await A.page.getByLabel(`Từ ${i + 1}`, { exact: true }).fill(words[i][0]);
    await A.page.getByLabel(`Nghĩa ${i + 1}`).fill(words[i][1]);
  }
  await A.page.getByRole("button", { name: "Đăng bài" }).click();
  await expect(A.page).toHaveURL(/\/c\/[a-z0-9]+$/);

  // A: đề thi hai câu
  await startEditor(A.page, "Bộ đề thi", "Đề kiểm tra nhanh");
  await A.page.getByLabel("Đề bài câu 1").fill("Hai cộng hai?");
  await A.page.getByLabel("Nội dung lựa chọn 1 của câu 1").fill("Ba");
  await A.page.getByLabel("Nội dung lựa chọn 2 của câu 1").fill("Bốn");
  await A.page.getByLabel("Đáp án đúng là lựa chọn 2 của câu 1").check();
  await A.page.getByRole("button", { name: "Thêm câu hỏi" }).click();
  await A.page.getByLabel("Loại câu 2").selectOption({ label: "Điền từ" });
  await A.page.getByLabel("Đề bài câu 2").fill("Mèo tiếng Nhật?");
  await A.page.getByLabel("Đáp án chấp nhận 1 của câu 2").fill("猫");
  await A.page.getByRole("button", { name: "Đăng bài" }).click();
  await expect(A.page).toHaveURL(/\/c\/[a-z0-9]+$/);
  const examUrl = A.page.url();
  const examId = examUrl.split("/").pop()!;

  // B: khám phá → mở bộ từ → ôn thẻ → luyện tập
  const p = B.page;
  await p.goto("/kham-pha");
  await p.getByRole("link", { name: "Động vật cơ bản" }).first().click();
  await p.getByRole("link", { name: "Học bằng thẻ" }).click();
  await p.waitForLoadState("networkidle");
  for (let i = 0; i < 3; i++) { await p.keyboard.press("Space"); await p.keyboard.press("2"); }
  await expect(p.getByRole("heading", { name: "Hôm nay bạn đã ôn 3 thẻ" })).toBeVisible();
  await p.getByRole("link", { name: "Về bộ từ vựng" }).click();
  await p.getByRole("link", { name: "Luyện tập" }).click();
  await p.waitForLoadState("networkidle");
  for (let i = 0; i < 3; i++) {
    const term = (await p.getByTestId("practice-term").textContent())!;
    await p.getByRole("button", { name: words.find((w) => w[0] === term)![1], exact: true }).click();
    await expect(p.getByTestId("feedback")).toContainText("Đúng");
    await p.getByRole("button", { name: i === 2 ? "Xem kết quả" : "Câu tiếp" }).click();
  }
  await expect(p.getByText("Bạn trả lời đúng 3/3")).toBeVisible();

  // B: làm đề → 2/2
  await p.goto(examUrl);
  await p.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  await expect(p).toHaveURL(/\/thi\/[a-z0-9]+$/);
  await p.waitForLoadState("networkidle");
  await p.getByRole("radio", { name: "Bốn" }).check();
  await p.getByLabel("Trả lời câu 2").fill("猫");
  await p.getByRole("button", { name: "Nộp bài" }).click();
  await expect(p).toHaveURL(/\/ket-qua$/);
  await expect(p.getByTestId("score")).toHaveText("2/2");
  const oldResultUrl = p.url();

  // A đổi đáp án đúng của câu 1 sang "Ba"
  await A.page.goto(`/c/${examId}/sua`);
  await A.page.waitForLoadState("networkidle");
  await A.page.getByLabel("Đáp án đúng là lựa chọn 1 của câu 1").check();
  await A.page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(A.page).toHaveURL(`/c/${examId}`);

  // Kết quả cũ không đổi
  await p.goto(oldResultUrl);
  await expect(p.getByTestId("score")).toHaveText("2/2");

  // Làm lại với cùng đáp án → 1/2 theo đề mới
  await p.goto(examUrl);
  await p.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  await expect(p).toHaveURL(/\/thi\/[a-z0-9]+$/);
  await p.waitForLoadState("networkidle");
  await p.getByRole("radio", { name: "Bốn" }).check();
  await p.getByLabel("Trả lời câu 2").fill("猫");
  await p.getByRole("button", { name: "Nộp bài" }).click();
  await expect(p.getByTestId("score")).toHaveText("1/2");

  // A xóa đề → trang đề và kết quả của B đều 404
  await A.page.goto(`/c/${examId}`);
  await A.page.getByRole("button", { name: "Xóa bài" }).click();
  await expect(A.page).toHaveURL(/\/kho-cua-toi/);
  await p.goto(examUrl);
  await expect(p.getByText("Không tìm thấy trang này")).toBeVisible();
  await p.goto(oldResultUrl);
  await expect(p.getByText("Không tìm thấy trang này")).toBeVisible();
  expect(await prisma.attempt.count()).toBe(0);

  await A.context.close(); await B.context.close();
});
