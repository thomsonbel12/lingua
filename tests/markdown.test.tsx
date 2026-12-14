import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Markdown } from "@/components/content/Markdown";

const html = (s: string) => renderToStaticMarkup(<Markdown source={s} />);

describe("Markdown an toàn", () => {
  it("<script> không xuất hiện trong HTML render", () => {
    const out = html("xin chào <script>alert(1)</script>");
    expect(out).not.toContain("<script");
  });
  it("link javascript: không tạo href nguy hiểm", () => {
    const out = html("[x](javascript:alert(1))");
    expect(out.toLowerCase()).not.toContain("javascript:");
  });
  it("link ngoài có rel nofollow noopener và target _blank", () => {
    const out = html("[a](https://example.com)");
    expect(out).toContain('href="https://example.com"');
    expect(out).toContain("nofollow");
    expect(out).toContain("noopener");
    expect(out).toContain('target="_blank"');
  });
  it("HTML thô không được render thành thẻ", () => {
    expect(html("<img src=x onerror=alert(1)>")).not.toContain("<img");
  });
  it("chữ Unicode giữ nguyên", () => {
    const t = "日本語 العربية 🙂 ภาษาไทย";
    expect(html(t)).toContain(t);
  });
});
