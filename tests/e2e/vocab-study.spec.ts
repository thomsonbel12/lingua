import { test, expect, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeVocabSet } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

const MEANING: Record<string, string> = { "猫": "mèo", "犬": "chó", "鳥": "chim" };
async function open(page: Page, path: string) { await page.goto(path); await page.waitForLoadState("networkidle"); }

test("lật thẻ bằng Space, bấm Đã nhớ → thẻ sau xuất hiện và box tăng", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const set = await makeVocabSet(a.id); await signIn(context, a.id);
  await open(page, `/c/${set.id}/on-tap`);
  await expect(page.getByTestId("card-term")).toHaveText("猫");
  await expect(page.getByText("Thẻ 1/3")).toBeVisible();
  await expect(page.getByRole("button", { name: "Đã nhớ" })).toHaveCount(0); // chưa lật thì chưa chấm
  await page.keyboard.press("Space");
  await expect(page.getByTestId("card-meaning")).toHaveText("mèo");
  await page.getByRole("button", { name: "Đã nhớ" }).click();
  await expect(page.getByTestId("card-term")).toHaveText("犬");
  await expect(page.getByText("Thẻ 2/3")).toBeVisible();
  // Thẻ chuyển ngay, việc lưu chạy nền → chờ dòng tiến độ xuất hiện.
  await expect.poll(() => prisma.vocabProgress.count()).toBe(1);
  const p = await prisma.vocabProgress.findFirstOrThrow({ include: { vocabItem: true } });
  expect(p.vocabItem.term).toBe("猫"); expect(p.box).toBe(1);
});

test("bấm Chưa nhớ (phím 1) → box về 0 và có dòng VocabReview đúng/sai", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const set = await makeVocabSet(a.id); await signIn(context, a.id);
  await open(page, `/c/${set.id}/on-tap`);
  await page.getByRole("button", { name: "Lật thẻ" }).click();
  await page.keyboard.press("1");
  await expect(page.getByTestId("card-term")).toHaveText("犬");
  await expect.poll(() => prisma.vocabReview.count()).toBe(1);
  const p = await prisma.vocabProgress.findFirstOrThrow();
  expect(p.box).toBe(0);
  expect((await prisma.vocabReview.findFirstOrThrow()).correct).toBe(false);
});

test("ôn hết thẻ → màn hình hoàn thành; mở lại ngay thì không còn thẻ đến hạn", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const set = await makeVocabSet(a.id); await signIn(context, a.id);
  await open(page, `/c/${set.id}/on-tap`);
  for (let i = 0; i < 3; i++) { await page.keyboard.press("Space"); await page.keyboard.press("2"); }
  await expect(page.getByRole("heading", { name: "Hôm nay bạn đã ôn 3 thẻ" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Về bộ từ vựng" })).toHaveAttribute("href", `/c/${set.id}`);
  await open(page, `/c/${set.id}/on-tap`);
  await expect(page.getByRole("heading", { name: "Hết thẻ cần ôn" })).toBeVisible();
  await expect(page.getByTestId("card-term")).toHaveCount(0);
});

test("thẻ đã quên xuất hiện lại khi mở lại; thẻ đã nhớ thì không", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const set = await makeVocabSet(a.id); await signIn(context, a.id);
  await open(page, `/c/${set.id}/on-tap`);
  await page.keyboard.press("Space"); await page.keyboard.press("2"); // 猫 nhớ
  await page.keyboard.press("Space"); await page.keyboard.press("1"); // 犬 quên
  await page.keyboard.press("Space"); await page.keyboard.press("2"); // 鳥 nhớ
  await expect(page.getByRole("heading", { name: "Hôm nay bạn đã ôn 3 thẻ" })).toBeVisible(); // đã lưu xong
  await open(page, `/c/${set.id}/on-tap`);
  await expect(page.getByTestId("card-term")).toHaveText("犬");
  await expect(page.getByText("Thẻ 1/1")).toBeVisible();
});

test("luyện tập: chọn đáp án hiện đúng/sai ngay, ghi VocabReview QUIZ, kết thúc hiện điểm", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const set = await makeVocabSet(a.id); await signIn(context, a.id);
  await open(page, `/c/${set.id}/luyen-tap`);
  let right = 0;
  for (let i = 0; i < 3; i++) {
    const term = (await page.getByTestId("practice-term").textContent())!.trim();
    const wrong = i === 1;
    const pick = wrong ? Object.values(MEANING).find((m) => m !== MEANING[term])! : MEANING[term];
    await page.getByRole("button", { name: pick, exact: true }).click();
    await expect(page.getByTestId("feedback")).toContainText(wrong ? "Sai" : "Đúng");
    if (!wrong) right++;
    await page.getByRole("button", { name: i === 2 ? "Xem kết quả" : "Câu tiếp" }).click();
  }
  await expect(page.getByText(`Bạn trả lời đúng ${right}/3`)).toBeVisible();
  const rows = await prisma.vocabReview.findMany();
  expect(rows).toHaveLength(3); expect(rows.every((r) => r.kind === "QUIZ")).toBe(true);
  expect(rows.filter((r) => r.correct)).toHaveLength(right);
});

test("luyện tập bộ 1 từ hiện thông báo cần thêm từ", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const set = await makeVocabSet(a.id, { words: [["猫", "mèo"]] }); await signIn(context, a.id);
  await open(page, `/c/${set.id}/luyen-tap`);
  await expect(page.getByText("Cần ít nhất 2 từ để luyện tập")).toBeVisible();
  await expect(page.getByRole("link", { name: "Sửa bộ từ vựng" })).toBeVisible();
});

test("bộ PRIVATE của người khác → 404 ở cả hai trang; khách → trang đăng nhập; không phải bộ từ vựng → 404", async ({ page, context, browser }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  const priv = await makeVocabSet(a.id, { visibility: "PRIVATE" });
  const guest = await browser.newPage();
  await guest.goto(`/c/${priv.id}/on-tap`.replace(/^/, "http://localhost:3100")); await expect(guest).toHaveURL(/dang-nhap/);
  await guest.close();
  await signIn(context, b.id);
  for (const p of ["on-tap", "luyen-tap"]) { await page.goto(`/c/${priv.id}/${p}`); await expect(page.getByText("Không tìm thấy trang này")).toBeVisible(); }
  const lang = await prisma.language.findUniqueOrThrow({ where: { code: "ja" } });
  const post = await prisma.content.create({ data: { type: "POST", title: "Bài", languageId: lang.id, authorId: a.id, visibility: "PUBLIC", status: "PUBLISHED" } });
  await page.goto(`/c/${post.id}/on-tap`); await expect(page.getByText("Không tìm thấy trang này")).toBeVisible();
});

test("hai trang dùng được ở 375px, không tràn ngang", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const set = await makeVocabSet(a.id); await signIn(context, a.id);
  await page.setViewportSize({ width: 375, height: 800 });
  for (const p of ["on-tap", "luyen-tap"]) {
    await open(page, `/c/${set.id}/${p}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});
