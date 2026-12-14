import { test, expect } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });

async function mk(authorId: string, code: string, title: string, o: Partial<{ visibility: "PUBLIC" | "UNLISTED" | "PRIVATE"; status: "PUBLISHED" | "PENDING_REVIEW"; type: "POST" | "LESSON" | "VOCAB_SET"; createdAt: Date }> = {}) {
  const lang = await prisma.language.findUniqueOrThrow({ where: { code } });
  return prisma.content.create({ data: { type: o.type ?? "POST", title, languageId: lang.id, authorId, visibility: o.visibility ?? "PUBLIC", status: o.status ?? "PUBLISHED", createdAt: o.createdAt } });
}

test("lọc theo ngôn ngữ chỉ còn nội dung của ngôn ngữ đó", async ({ page }) => {
  const a = await makeUser("a@ex.com");
  await mk(a.id, "ja", "Bài tiếng Nhật"); await mk(a.id, "en", "Bài tiếng Anh");
  await page.goto("/kham-pha?ngon-ngu=ja");
  await expect(page.getByRole("heading", { name: "Bài tiếng Nhật" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bài tiếng Anh" })).toHaveCount(0);
});

test("bấm một lời chào ở trang chủ → khám phá đúng ngôn ngữ", async ({ page }) => {
  const a = await makeUser("a@ex.com");
  await mk(a.id, "ja", "Bài tiếng Nhật"); await mk(a.id, "en", "Bài tiếng Anh");
  await page.goto("/");
  await page.getByRole("link", { name: /こんにちは/ }).click();
  await expect(page).toHaveURL(/ngon-ngu=ja/);
  await expect(page.getByRole("heading", { name: "Bài tiếng Nhật" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bài tiếng Anh" })).toHaveCount(0);
});

test("UNLISTED, PRIVATE và bài chờ duyệt không xuất hiện ở khám phá và trang chủ", async ({ page }) => {
  const a = await makeUser("a@ex.com");
  await mk(a.id, "en", "Công khai ổn");
  await mk(a.id, "en", "Qua link", { visibility: "UNLISTED" });
  await mk(a.id, "en", "Riêng tư", { visibility: "PRIVATE" });
  await mk(a.id, "en", "Chờ duyệt", { status: "PENDING_REVIEW" });
  for (const url of ["/kham-pha", "/"]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Công khai ổn" })).toBeVisible();
    for (const hidden of ["Qua link", "Riêng tư", "Chờ duyệt"]) await expect(page.getByRole("heading", { name: hidden })).toHaveCount(0);
  }
});

test("lọc theo loại", async ({ page }) => {
  const a = await makeUser("a@ex.com");
  await mk(a.id, "en", "Một bài học", { type: "LESSON" }); await mk(a.id, "en", "Một bài viết", { type: "POST" });
  await page.goto("/kham-pha?loai=LESSON");
  await expect(page.getByRole("heading", { name: "Một bài học" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Một bài viết" })).toHaveCount(0);
});

test("'Xem thêm' nạp trang kế tiếp, không lặp bài", async ({ page }) => {
  const a = await makeUser("a@ex.com");
  for (let i = 0; i < 15; i++) await mk(a.id, "en", `Bài số ${String(i).padStart(2, "0")}`, { createdAt: new Date(Date.now() - i * 1000) });
  await page.goto("/kham-pha");
  await expect(page.locator(".card h3")).toHaveCount(12);
  await page.getByRole("link", { name: "Xem thêm" }).click();
  await expect(page.locator(".card h3")).toHaveCount(3);
  await expect(page.getByRole("link", { name: "Xem thêm" })).toHaveCount(0);
  const titles = await page.locator(".card h3").allTextContents();
  expect(titles).toEqual(["Bài số 12", "Bài số 13", "Bài số 14"]);
});

test("khám phá rỗng có lời mời viết bài", async ({ page }) => {
  await page.goto("/kham-pha?ngon-ngu=ja");
  await expect(page.getByText("Chưa có nội dung nào")).toBeVisible();
});

test("kho của tôi hiện mọi bài của tôi với nhãn đúng; tab theo loại; khách bị chuyển tới đăng nhập", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); const b = await makeUser("b@ex.com");
  await mk(a.id, "en", "Của tôi công khai");
  await mk(a.id, "en", "Của tôi riêng", { visibility: "PRIVATE", type: "LESSON" });
  await mk(a.id, "en", "Của tôi chờ", { status: "PENDING_REVIEW" });
  await mk(b.id, "en", "Của người khác");
  await page.goto("/kho-cua-toi");
  await expect(page).toHaveURL(/dang-nhap/);
  await signIn(context, a.id);
  await page.goto("/kho-cua-toi");
  await expect(page.locator(".card h3")).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "Của người khác" })).toHaveCount(0);
  await expect(page.locator(".card", { hasText: "Của tôi riêng" }).locator(".badge", { hasText: "Riêng tư" })).toBeVisible();
  await expect(page.locator(".card", { hasText: "Của tôi chờ" }).locator(".badge", { hasText: "Đang chờ duyệt" })).toBeVisible();
  await page.getByRole("link", { name: "Bài học" }).click();
  await expect(page.locator(".card h3")).toHaveCount(1);
});

test("người mới: kho trống có nút 'Viết bài đầu tiên'", async ({ page, context }) => {
  const a = await makeUser("a@ex.com"); await signIn(context, a.id);
  await page.goto("/kho-cua-toi");
  await page.getByRole("link", { name: "Viết bài đầu tiên" }).click();
  await expect(page).toHaveURL(/\/viet/);
});

test("trang người dùng chỉ liệt kê nội dung công khai của họ", async ({ page }) => {
  const a = await makeUser("a@ex.com", { name: "Lan" });
  await mk(a.id, "en", "Công khai của Lan"); await mk(a.id, "en", "Riêng của Lan", { visibility: "PRIVATE" });
  await page.goto(`/nguoi-dung/${a.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Lan");
  await expect(page.getByRole("heading", { name: "Công khai của Lan" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Riêng của Lan" })).toHaveCount(0);
});

test("mã ngôn ngữ không tồn tại → rỗng, không hiện toàn bộ nội dung", async ({ page }) => {
  const a = await makeUser("a@ex.com");
  await mk(a.id, "en", "Bài tiếng Anh");
  await page.goto("/kham-pha?ngon-ngu=zz");
  await expect(page.getByRole("heading", { name: "Bài tiếng Anh" })).toHaveCount(0);
  await expect(page.getByText("Chưa có nội dung nào")).toBeVisible();
});

test("con-tro rác không làm hỏng trang", async ({ page }) => {
  const a = await makeUser("a@ex.com");
  await mk(a.id, "en", "Bài tiếng Anh");
  const res = await page.goto("/kham-pha?con-tro=khong-ton-tai");
  expect(res!.status()).toBe(200);
});
