import { test, expect } from "@playwright/test";

test.describe("khung giao diện", () => {
  test("trang chủ không tràn ngang ở 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("tab được đến mọi liên kết trên header", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const reached: string[] = [];
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("Tab");
      reached.push(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.innerText?.trim() ?? ""));
    }
    for (const name of ["Khám phá", "Viết bài", "Đăng nhập", "Đăng ký"]) expect(reached).toContain(name);
  });

  test("chữ Nhật, Ả Rập, Thái hiển thị bằng glyph thật, không ra ô vuông", async ({ page }) => {
    await page.goto("/");
    const bad = await page.evaluate(() => {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const ctx = c.getContext("2d")!;
      const font = getComputedStyle(document.body).fontFamily;
      const paint = (ch: string) => { ctx.clearRect(0, 0, 64, 64); ctx.font = `40px ${font}`; ctx.fillText(ch, 4, 48); return ctx.getImageData(0, 0, 64, 64).data.join(","); };
      const tofu = paint("\u{10FFFF}");
      return ["こ", "你", "م", "ส", "안"].filter((ch) => paint(ch) === tofu);
    });
    expect(bad).toEqual([]);
  });

  test("có skip link và focus nhìn thấy được", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
    expect(outline).not.toBe("none");
    expect(await page.evaluate(() => document.activeElement?.textContent)).toContain("Bỏ qua");
  });
});
