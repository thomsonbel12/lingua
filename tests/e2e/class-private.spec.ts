import { test, expect } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { makeUser, signIn, seedLanguages, prisma, makeClass, classPost } from "./helpers";

test.beforeEach(async () => { await resetDb(); await seedLanguages(); });
const NOT_FOUND = "Không tìm thấy trang này";

test("người ngoài và khách không thấy lớp private, tài liệu của lớp, Khám phá hay trang cá nhân", async ({ page, context, browser }) => {
  const o = await makeUser("o@ex.com"); const x = await makeUser("x@ex.com");
  const cls = await makeClass(o.id, { visibility: "PRIVATE" }); const doc = await classPost(o.id, cls.id, "Tài liệu mật của lớp");
  const guest = await browser.newPage();
  for (const p of [`/lop/${cls.id}`, `/c/${doc.id}`]) { await guest.goto(`http://localhost:3100${p}`); await expect(guest.getByText(NOT_FOUND)).toBeVisible(); }
  await guest.close();
  await signIn(context, x.id);
  for (const p of [`/lop/${cls.id}`, `/c/${doc.id}`, `/c/${doc.id}/on-tap`, `/lop/${cls.id}/quan-ly`]) { await page.goto(p); await expect(page.getByText(NOT_FOUND)).toBeVisible(); }
  for (const p of ["/kham-pha", `/nguoi-dung/${o.id}`]) { await page.goto(p); await expect(page.getByText("Tài liệu mật của lớp")).toHaveCount(0); }
});

test("link mời: khách đăng ký qua next, chỉ mở link không tham gia, bấm mới vào lớp", async ({ page }) => {
  const o = await makeUser("o@ex.com", { name: "Cô Lan" });
  const cls = await makeClass(o.id, { name: "Luyện thi N5", visibility: "PRIVATE" }); await classPost(o.id, cls.id, "Đề cương");
  await page.goto(`/moi/${cls.inviteCode}`);
  await expect(page.getByRole("heading", { name: "Luyện thi N5" })).toBeVisible();
  await expect(page.getByText("Cô Lan")).toBeVisible();
  await page.locator(".invite-page").getByRole("link", { name: "Đăng ký" }).click();
  await page.getByLabel("Tên hiển thị").fill("Minh"); await page.getByLabel("Email").fill("m@ex.com"); await page.getByLabel("Mật khẩu").fill("matkhau123");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page).toHaveURL(new RegExp(`/moi/${cls.inviteCode}$`));
  expect(await prisma.classMember.count({ where: { classId: cls.id } })).toBe(1); // chỉ chủ lớp: mở link chưa tham gia
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Tham gia lớp" }).click();
  await expect(page).toHaveURL(`/lop/${cls.id}`);
  await expect(page.getByRole("heading", { name: "Đề cương" })).toBeVisible();
  expect(await prisma.classMember.count({ where: { classId: cls.id } })).toBe(2);
});

test("tạo lại link: mã cũ hết hiệu lực, mã mới vào được", async ({ page, context, browser }) => {
  const o = await makeUser("o@ex.com"); const cls = await makeClass(o.id, { visibility: "PRIVATE" }); const old = cls.inviteCode!;
  await signIn(context, o.id);
  await page.goto(`/lop/${cls.id}/quan-ly`); await page.waitForLoadState("networkidle");
  await expect(page.getByLabel("Link mời")).toHaveValue(new RegExp(`/moi/${old}$`));
  await page.getByRole("button", { name: "Tạo lại link" }).click();
  await expect(page.getByLabel("Link mời")).not.toHaveValue(new RegExp(old));
  const fresh = (await prisma.classroom.findUniqueOrThrow({ where: { id: cls.id } })).inviteCode!;
  const g = await browser.newPage();
  await g.goto(`http://localhost:3100/moi/${old}`); await expect(g.getByText("Link mời không còn hiệu lực")).toBeVisible();
  await g.goto(`http://localhost:3100/moi/sai-ma`); await expect(g.getByText("Link mời không còn hiệu lực")).toBeVisible();
  await g.goto(`http://localhost:3100/moi/${fresh}`); await expect(g.getByRole("button", { name: /Tham gia lớp|Đăng nhập/ }).or(g.getByRole("link", { name: "Đăng nhập" })).first()).toBeVisible();
  await g.close();
});

test("xóa thành viên khỏi lớp → họ mất quyền xem lớp và tài liệu ngay", async ({ page, context, browser }) => {
  const o = await makeUser("o@ex.com"); const m = await makeUser("m@ex.com", { name: "Bạn Minh" });
  const cls = await makeClass(o.id, { visibility: "PRIVATE", members: [m.id] }); const doc = await classPost(o.id, cls.id, "Tài liệu lớp");
  const mctx = await browser.newContext(); await signIn(mctx, m.id); const mp = await mctx.newPage();
  await mp.goto(`http://localhost:3100/c/${doc.id}`); await expect(mp.getByRole("heading", { level: 1 })).toContainText("Tài liệu lớp");
  await signIn(context, o.id);
  await page.goto(`/lop/${cls.id}/quan-ly`); await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Xóa Bạn Minh khỏi lớp" }).click();
  await expect(page.getByRole("button", { name: "Xóa Bạn Minh khỏi lớp" })).toHaveCount(0);
  for (const p of [`/lop/${cls.id}`, `/c/${doc.id}`]) { await mp.goto(`http://localhost:3100${p}`); await expect(mp.getByText(NOT_FOUND)).toBeVisible(); }
  await mctx.close();
});

test("next giả mạo khi đăng nhập → về trang chủ", async ({ page }) => {
  await makeUser("a@ex.com");
  for (const bad of ["//evil.example", "https://evil.example"]) {
    await page.goto(`/dang-nhap?next=${encodeURIComponent(bad)}`);
    await page.getByLabel("Email").fill("a@ex.com"); await page.getByLabel("Mật khẩu").fill("matkhau123");
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL("http://localhost:3100/");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
  }
});

test("trang lời mời không tràn ngang ở 375px", async ({ page }) => {
  const o = await makeUser("o@ex.com"); const cls = await makeClass(o.id, { name: "Lớp có tên rất dài để kiểm tra việc xuống dòng trên điện thoại nhỏ", visibility: "PRIVATE" });
  await page.setViewportSize({ width: 375, height: 760 }); await page.goto(`/moi/${cls.inviteCode}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
