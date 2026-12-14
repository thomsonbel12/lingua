import { test, expect, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeExam, SECRET_EXPLANATION } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

async function begin(page: Page, examId: string) {
  await page.goto(`/c/${examId}`);
  await page.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  await expect(page).toHaveURL(/\/thi\/[a-z0-9]+$/);
  await page.waitForLoadState("networkidle");
}
async function answerAll(page: Page) {
  await page.getByRole("radio", { name: "Bốn" }).check();
  await page.getByLabel("Trả lời câu 2").fill("ねこ");
  await page.getByRole("radio", { name: "Đúng" }).check();
}

test("làm đề 3 câu, nộp → điểm đúng, hiện đáp án và lời giải", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id); await signIn(context, b.id);
  await begin(page, exam.id);
  await answerAll(page);
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page).toHaveURL(/\/ket-qua$/);
  await expect(page.getByTestId("score")).toHaveText("4/4");
  await expect(page.getByText(SECRET_EXPLANATION)).toBeVisible();
  await expect(page.getByText("Đáp án đúng").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Về bộ đề" })).toHaveAttribute("href", `/c/${exam.id}`);
});

test("trả lời sai một phần: điểm 2/4 và câu sai được đánh dấu bằng chữ", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id); await signIn(context, b.id);
  await begin(page, exam.id);
  await page.getByRole("radio", { name: "Ba" }).check();   // sai (2 điểm)
  await page.getByLabel("Trả lời câu 2").fill("猫");        // đúng
  await page.getByRole("radio", { name: "Đúng" }).check(); // đúng
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page.getByTestId("score")).toHaveText("2/4");
  await expect(page.locator(".result-item", { hasText: "Hai cộng hai" }).getByText("✗ Sai")).toBeVisible();
  await expect(page.locator(".result-item", { hasText: "Mèo tiếng Nhật" }).getByText("✓ Đúng")).toBeVisible();
});

test("đề tắt xem đáp án: kết quả không có đáp án đúng và lời giải", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id, { showAnswers: false }); await signIn(context, b.id);
  await begin(page, exam.id); await answerAll(page);
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page.getByTestId("score")).toHaveText("4/4");
  const html = await page.content();
  expect(html).not.toContain(SECRET_EXPLANATION);
  await expect(page.getByText("Đáp án đúng")).toHaveCount(0);
});

test("trang làm bài không chứa đáp án đúng hay lời giải trong HTML", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id); await signIn(context, b.id);
  await begin(page, exam.id);
  const html = await page.content();
  expect(html).toContain("Hai cộng hai bằng mấy?");
  expect(html).not.toContain(SECRET_EXPLANATION);
  expect(html).not.toContain("ねこ");
  expect(html).not.toContain('"correct"');
  const res = await page.request.get(page.url());
  const raw = await res.text(); // nguồn gửi từ máy chủ, gồm cả dữ liệu RSC
  expect(raw).not.toContain(SECRET_EXPLANATION); expect(raw).not.toContain("ねこ");
});

test("đồng hồ đếm ngược hiện và tự nộp khi hết giờ", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id, { timeLimitMinutes: 1 }); await signIn(context, b.id);
  await begin(page, exam.id);
  await expect(page.getByRole("timer")).toContainText(/0[01]:\d\d/);
  const att = await prisma.attempt.findFirstOrThrow();
  await prisma.attempt.update({ where: { id: att.id }, data: { deadlineAt: new Date(Date.now() + 6000) } });
  await page.reload(); await page.waitForLoadState("networkidle");
  await page.getByRole("radio", { name: "Bốn" }).check();
  await expect(page.getByRole("status").filter({ hasText: "Còn dưới 1 phút" })).toBeVisible();
  await expect(page).toHaveURL(/\/ket-qua$/, { timeout: 20_000 });
  await expect(page.getByTestId("score")).toHaveText("2/4");
});

test("đóng trang rồi mở lại: đáp án nháp vẫn còn", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id); await signIn(context, b.id);
  await begin(page, exam.id);
  await page.getByRole("radio", { name: "Bốn" }).check();
  await page.getByLabel("Trả lời câu 2").fill("ねこ");
  await expect.poll(async () => JSON.stringify((await prisma.attempt.findFirstOrThrow()).answers ?? {}), { timeout: 15_000 }).toContain("ねこ");
  await page.goto("/");
  await page.goto(`/c/${exam.id}`);
  await page.getByRole("button", { name: "Bắt đầu làm bài" }).click(); // trả lại lượt đang dở
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("radio", { name: "Bốn" })).toBeChecked();
  await expect(page.getByLabel("Trả lời câu 2")).toHaveValue("ねこ");
  expect(await prisma.attempt.count()).toBe(1);
});

test("người khác mở lượt và kết quả của tôi → 404; nộp rồi quay lại trang làm bài → chuyển tới kết quả", async ({ page, context, browser }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com"); const c = await makeUser("c@ex.com");
  const exam = await makeExam(a.id); await signIn(context, b.id);
  await begin(page, exam.id);
  const takeUrl = page.url();
  const other = await browser.newContext(); await signIn(other, c.id);
  const op = await other.newPage();
  await op.goto(takeUrl); await expect(op.getByText("Không tìm thấy trang này")).toBeVisible();
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await page.getByRole("button", { name: "Vẫn nộp bài" }).click();
  await expect(page).toHaveURL(/\/ket-qua$/);
  await op.goto(page.url()); await expect(op.getByText("Không tìm thấy trang này")).toBeVisible();
  await page.goto(takeUrl);
  await expect(page).toHaveURL(/\/ket-qua$/);
  await other.close();
});

test("còn câu trống: có hộp xác nhận trước khi nộp; quay lại làm tiếp thì chưa nộp", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id); await signIn(context, b.id);
  await begin(page, exam.id);
  await page.getByRole("radio", { name: "Bốn" }).check();
  await expect(page.getByText("Đã trả lời 1/3")).toBeVisible();
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Còn 2 câu chưa trả lời");
  await page.getByRole("button", { name: "Quay lại làm tiếp" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  expect((await prisma.attempt.findFirstOrThrow()).status).toBe("IN_PROGRESS");
});

test("Làm lại tạo lượt mới và trang đề liệt kê các lần làm", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id); await signIn(context, b.id);
  await begin(page, exam.id); await answerAll(page);
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page.getByTestId("score")).toHaveText("4/4");
  await page.getByRole("button", { name: "Làm lại" }).click();
  await expect(page).toHaveURL(/\/thi\/[a-z0-9]+$/);
  expect(await prisma.attempt.count()).toBe(2);
  await page.goto(`/c/${exam.id}`);
  await expect(page.locator(".attempt-list li")).toHaveCount(1);
  await expect(page.locator(".attempt-list")).toContainText("4/4");
});

test("điền từ theo quy tắc: hoa/thường được, thiếu dấu tiếng Việt sai, kana khác nhau sai", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const exam = await makeExam(a.id, { timeLimitMinutes: null, questions: [
    { kind: "FILL", prompt: "Từ nào nghĩa là 'nhưng'?", correct: ["mà"] },
    { kind: "FILL", prompt: "Viết 'mèo' bằng hiragana", correct: ["ねこ"] },
    { kind: "FILL", prompt: "Viết 'chào' kiểu hoa", correct: ["Xin Chào"] },
  ] });
  await signIn(context, b.id); await begin(page, exam.id);
  await page.getByLabel("Trả lời câu 1").fill("ma");
  await page.getByLabel("Trả lời câu 2").fill("ネコ");
  await page.getByLabel("Trả lời câu 3").fill("  xin   CHÀO ");
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page.getByTestId("score")).toHaveText("1/3");
});
