import { test, expect, type Browser } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { seedLanguages, makeUser, signIn, prisma } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });
const NOT_FOUND = "Không tìm thấy trang này";
const BASE = "http://localhost:3100";

async function register(browser: Browser, email: string, name: string) {
  const context = await browser.newContext(); const page = await context.newPage();
  await page.goto(`${BASE}/dang-ky`);
  await page.getByLabel("Tên hiển thị").fill(name); await page.getByLabel("Email").fill(email); await page.getByLabel("Mật khẩu").fill("matkhau123");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.locator(".header__actions")).toContainText(name);
  return { context, page };
}

test("hành trình lớp học: gói → lớp private → đề → mời → làm bài → kết quả → đổi link → xóa thành viên → tắt gói → xóa lớp", async ({ browser }) => {
  // Quản trị viên bật gói cho cô Lan
  const adminUser = await makeUser("ad@ex.com", { admin: true });
  const admin = await browser.newContext(); await signIn(admin, adminUser.id); const ap = await admin.newPage();
  const lan = await register(browser, "lan@ex.com", "Cô Lan"); const L = lan.page;
  await ap.goto(`${BASE}/quan-tri/nguoi-dung`); await ap.waitForLoadState("networkidle");
  await ap.getByRole("button", { name: "Bật gói cho Cô Lan" }).click();
  await expect(ap.getByRole("row", { name: /Cô Lan/ })).toContainText("Có thể tạo lớp private");

  // Cô Lan tạo lớp private
  await L.goto(`${BASE}/lop/tao`); await L.waitForLoadState("networkidle");
  await L.getByLabel("Tên lớp").fill("Luyện thi N5");
  await L.getByLabel("Ngôn ngữ", { exact: true }).selectOption({ label: "Tiếng Nhật" });
  await L.getByLabel("Riêng tư").check();
  await L.getByRole("button", { name: "Tạo lớp" }).click();
  await expect(L.getByRole("heading", { level: 1 })).toContainText("Luyện thi N5");
  const classUrl = L.url(); const classId = classUrl.split("/").pop()!;

  // Đăng đề vào lớp
  await L.getByRole("link", { name: "Đăng tài liệu" }).click(); await L.waitForLoadState("networkidle");
  await L.getByLabel("Loại", { exact: true }).selectOption({ label: "Bộ đề thi" });
  await L.getByLabel("Tiêu đề").fill("Đề N5 tuần 1");
  await L.getByLabel("Đề bài câu 1").fill("Hai cộng hai?");
  await L.getByLabel("Nội dung lựa chọn 1 của câu 1").fill("Ba");
  await L.getByLabel("Nội dung lựa chọn 2 của câu 1").fill("Bốn");
  await L.getByLabel("Đáp án đúng là lựa chọn 2 của câu 1").check();
  await L.getByRole("button", { name: "Thêm câu hỏi" }).click();
  await L.getByLabel("Loại câu 2").selectOption({ label: "Điền từ" });
  await L.getByLabel("Đề bài câu 2").fill("Mèo tiếng Nhật?");
  await L.getByLabel("Đáp án chấp nhận 1 của câu 2").fill("猫");
  await L.getByRole("button", { name: "Đăng bài" }).click();
  await expect(L).toHaveURL(/\/c\/[a-z0-9]+$/);
  const examUrl = L.url();

  // Giao bài và lấy link mời
  await L.goto(classUrl); await L.waitForLoadState("networkidle");
  await L.getByRole("button", { name: "Giao bài" }).click();
  await expect(L.locator(".assign-list")).toContainText("Đề N5 tuần 1");
  await L.goto(`${classUrl}/quan-ly`); await L.waitForLoadState("networkidle");
  const inviteUrl = await L.getByLabel("Link mời").inputValue();
  expect(inviteUrl).toMatch(/\/moi\/[A-Za-z0-9_-]{22}$/);

  // Minh mở link khi chưa đăng nhập → đăng ký qua next → tham gia → làm đề
  const minhCtx = await browser.newContext(); const M = await minhCtx.newPage();
  await M.goto(inviteUrl);
  await M.locator(".invite-page").getByRole("link", { name: "Đăng ký" }).click();
  await M.getByLabel("Tên hiển thị").fill("Minh"); await M.getByLabel("Email").fill("minh@ex.com"); await M.getByLabel("Mật khẩu").fill("matkhau123");
  await M.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(M).toHaveURL(inviteUrl);
  await M.waitForLoadState("networkidle");
  await M.getByRole("button", { name: "Tham gia lớp" }).click();
  await expect(M).toHaveURL(classUrl);
  await M.locator(".assign-list").getByRole("link", { name: "Đề N5 tuần 1" }).click();
  await M.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  await expect(M).toHaveURL(/\/thi\/[a-z0-9]+$/); await M.waitForLoadState("networkidle");
  await M.getByRole("radio", { name: "Bốn" }).check(); await M.getByLabel("Trả lời câu 2").fill("猫");
  await M.getByRole("button", { name: "Nộp bài" }).click();
  await expect(M.getByTestId("score")).toHaveText("2/2");
  const resultUrl = M.url();

  // Cô Lan xem kết quả
  await L.goto(classUrl); await L.getByRole("link", { name: "Xem kết quả" }).click();
  await expect(L.getByRole("row", { name: /Minh/ })).toContainText("2/2");

  // Cô Lan tạo lại link; Hoa với link cũ không vào được, mở thẳng đề cũng 404
  await L.goto(`${classUrl}/quan-ly`); await L.waitForLoadState("networkidle");
  await L.getByRole("button", { name: "Tạo lại link" }).click();
  await expect(L.getByLabel("Link mời")).not.toHaveValue(inviteUrl);
  const hoa = await register(browser, "hoa@ex.com", "Hoa");
  await hoa.page.goto(inviteUrl); await expect(hoa.page.getByText("Link mời không còn hiệu lực")).toBeVisible();
  await hoa.page.goto(examUrl); await expect(hoa.page.getByText(NOT_FOUND)).toBeVisible();

  // Cô Lan xóa Minh khỏi lớp → Minh mất quyền, kể cả kết quả cũ
  await L.getByRole("button", { name: "Xóa Minh khỏi lớp" }).click();
  await expect(L.getByRole("button", { name: "Xóa Minh khỏi lớp" })).toHaveCount(0);
  for (const u of [classUrl, examUrl, resultUrl]) { await M.goto(u); await expect(M.getByText(NOT_FOUND)).toBeVisible(); }

  // Quản trị viên tắt gói: lớp cũ vẫn dùng được, không tạo thêm lớp private
  await ap.goto(`${BASE}/quan-tri/nguoi-dung`); await ap.waitForLoadState("networkidle");
  await ap.getByRole("button", { name: "Tắt gói cho Cô Lan" }).click();
  await expect(ap.getByRole("row", { name: /Cô Lan/ })).toContainText("Chưa có gói");
  await L.goto(classUrl); await expect(L.getByRole("heading", { level: 1 })).toContainText("Luyện thi N5");
  await L.goto(`${BASE}/lop/tao`);
  await expect(L.getByLabel("Riêng tư")).toBeDisabled(); await expect(L.getByText("Lớp riêng tư cần gói")).toBeVisible();

  // Xóa lớp → mọi trang liên quan 404
  await L.goto(`${classUrl}/quan-ly`); await L.waitForLoadState("networkidle");
  await L.getByRole("button", { name: "Xóa lớp" }).click(); await L.getByRole("button", { name: "Xác nhận xóa lớp" }).click();
  await expect(L).toHaveURL(`${BASE}/lop`);
  for (const u of [classUrl, examUrl]) { await L.goto(u); await expect(L.getByText(NOT_FOUND)).toBeVisible(); }
  expect(await prisma.classroom.count({ where: { id: classId } })).toBe(0);
  expect(await prisma.attempt.count()).toBe(0);
  await Promise.all([admin.close(), lan.context.close(), minhCtx.close(), hoa.context.close()]);
});
