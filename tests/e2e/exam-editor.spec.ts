import { test, expect } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeExam, makeVocabSet, SECRET_EXPLANATION } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

async function openEditor(page: import("@playwright/test").Page, title: string) {
  await page.goto("/viet");
  await page.getByLabel("Loại", { exact: true }).selectOption({ label: "Bộ đề thi" });
  await page.getByLabel("Ngôn ngữ", { exact: true }).selectOption({ label: "Tiếng Nhật" });
  await page.getByLabel("Tiêu đề").fill(title);
}

test("tạo đề 3 câu (một đáp án, nhiều đáp án, điền từ) giới hạn 10 phút → trang đề hiện 3 câu và 10 phút", async ({ page, context }) => {
  const u = await makeUser("a@ex.com"); await signIn(context, u.id);
  await openEditor(page, "Đề N5 đầu tiên");
  await page.getByLabel("Thời gian làm bài (phút)").fill("10");
  // Câu 1: một đáp án
  await page.getByLabel("Đề bài câu 1").fill("Hai cộng hai?");
  await page.getByLabel("Nội dung lựa chọn 1 của câu 1").fill("Ba");
  await page.getByLabel("Nội dung lựa chọn 2 của câu 1").fill("Bốn");
  await page.getByLabel("Đáp án đúng là lựa chọn 2 của câu 1").check();
  // Câu 2: nhiều đáp án
  await page.getByRole("button", { name: "Thêm câu hỏi" }).click();
  await page.getByLabel("Loại câu 2").selectOption({ label: "Nhiều đáp án" });
  await page.getByLabel("Đề bài câu 2").fill("Chọn số chẵn");
  await page.getByLabel("Nội dung lựa chọn 1 của câu 2").fill("1");
  await page.getByLabel("Nội dung lựa chọn 2 của câu 2").fill("2");
  await page.getByRole("button", { name: "Thêm lựa chọn câu 2" }).click();
  await page.getByLabel("Nội dung lựa chọn 3 của câu 2").fill("4");
  await page.getByLabel("Đáp án đúng là lựa chọn 2 của câu 2").check();
  await page.getByLabel("Đáp án đúng là lựa chọn 3 của câu 2").check();
  // Câu 3: điền từ
  await page.getByRole("button", { name: "Thêm câu hỏi" }).click();
  await page.getByLabel("Loại câu 3").selectOption({ label: "Điền từ" });
  await page.getByLabel("Đề bài câu 3").fill("Mèo tiếng Nhật?");
  await page.getByLabel("Đáp án chấp nhận 1 của câu 3").fill("猫");
  await page.getByRole("button", { name: "Đăng bài" }).click();

  await expect(page).toHaveURL(/\/c\/[a-z0-9]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Đề N5 đầu tiên");
  await expect(page.getByText("3 câu hỏi")).toBeVisible();
  await expect(page.getByText("10 phút")).toBeVisible();
  const saved = await prisma.question.findMany({ orderBy: { position: "asc" } });
  expect(saved.map((q) => q.kind)).toEqual(["SINGLE", "MULTIPLE", "FILL"]);
  expect(saved[0].correct).toEqual(["1"]); expect(saved[1].correct.sort()).toEqual(["1", "2"]); expect(saved[2].correct).toEqual(["猫"]);
});

test("đề thiếu đáp án đúng báo lỗi nêu số câu và không mất dữ liệu đã nhập", async ({ page, context }) => {
  const u = await makeUser("a@ex.com"); await signIn(context, u.id);
  await openEditor(page, "Đề lỗi");
  await page.getByLabel("Đề bài câu 1").fill("Câu thiếu đáp án");
  await page.getByLabel("Nội dung lựa chọn 1 của câu 1").fill("A");
  await page.getByLabel("Nội dung lựa chọn 2 của câu 1").fill("B");
  await page.getByRole("button", { name: "Đăng bài" }).click();
  await expect(page.locator(".field__error")).toContainText("Câu 1");
  await expect(page.getByLabel("Tiêu đề")).toHaveValue("Đề lỗi");
  await expect(page.getByLabel("Đề bài câu 1")).toHaveValue("Câu thiếu đáp án");
  await expect(page.getByLabel("Nội dung lựa chọn 2 của câu 1")).toHaveValue("B");
});

test("nguồn HTML của trang đề không chứa đáp án đúng hay lời giải; người làm cũng không thấy", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id);
  await signIn(context, b.id);
  await page.goto(`/c/${exam.id}`);
  const html = await page.content();
  expect(html).not.toContain(SECRET_EXPLANATION);
  expect(html).not.toContain("ねこ");
  expect(html).not.toContain("Hai cộng hai"); // đề bài chỉ xuất hiện khi bắt đầu làm
  await expect(page.getByRole("button", { name: "Bắt đầu làm bài" })).toBeVisible();
  await expect(page.getByText("3 câu hỏi")).toBeVisible();
});

test("khách thấy liên kết đăng nhập thay cho nút làm bài", async ({ page }) => {
  const a = await makeUser("a@ex.com"); const exam = await makeExam(a.id, { timeLimitMinutes: null });
  await page.goto(`/c/${exam.id}`);
  await expect(page.getByText("Không giới hạn thời gian")).toBeVisible();
  await expect(page.getByRole("button", { name: "Bắt đầu làm bài" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Đăng nhập để làm bài/ })).toBeVisible();
});

test("sửa đề: đổi đề bài và đáp án rồi lưu", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); await signIn(context, a.id);
  const exam = await makeExam(a.id);
  await page.goto(`/c/${exam.id}/sua`);
  await page.waitForLoadState("networkidle"); // đợi trang hydrate xong trước khi gõ
  await expect(page.getByLabel("Đề bài câu 1")).toHaveValue("Hai cộng hai bằng mấy?");
  await expect(page.getByLabel("Thời gian làm bài (phút)")).toHaveValue("10");
  await page.getByLabel("Đề bài câu 1").fill("Ba cộng ba bằng mấy?");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page).toHaveURL(new RegExp(`/c/${exam.id}$`));
  expect((await prisma.question.findFirstOrThrow({ where: { contentId: exam.id }, orderBy: { position: "asc" } })).prompt).toBe("Ba cộng ba bằng mấy?");
  expect(await prisma.question.count({ where: { contentId: exam.id } })).toBe(3);
});

test("khám phá lọc loại Bộ đề thi", async ({ page }) => {
  const a = await makeUser("a@ex.com");
  await makeExam(a.id, { title: "Đề có trong khám phá" }); await makeVocabSet(a.id, { title: "Bộ từ không phải đề" });
  await page.goto("/kham-pha");
  await page.getByRole("link", { name: "Bộ đề thi" }).click();
  await expect(page.getByRole("heading", { name: "Đề có trong khám phá" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bộ từ không phải đề" })).toHaveCount(0);
});

test("bộ từ vựng có nút Học bằng thẻ và Luyện tập cho người đăng nhập, không có cho khách", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const set = await makeVocabSet(a.id);
  await page.goto(`/c/${set.id}`);
  await expect(page.getByRole("link", { name: "Học bằng thẻ" })).toHaveCount(0);
  await signIn(context, a.id); await page.goto(`/c/${set.id}`);
  await expect(page.getByRole("link", { name: "Học bằng thẻ" })).toHaveAttribute("href", `/c/${set.id}/on-tap`);
  await expect(page.getByRole("link", { name: "Luyện tập" })).toHaveAttribute("href", `/c/${set.id}/luyen-tap`);
});
