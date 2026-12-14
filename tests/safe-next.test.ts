import { describe, it, expect } from "vitest";
import { safeNext } from "@/server/auth/next";

describe("safeNext", () => {
  it("giữ đường dẫn nội bộ", () => {
    expect(safeNext("/moi/abc")).toBe("/moi/abc");
    expect(safeNext("/lop/tao?x=1")).toBe("/lop/tao?x=1");
  });
  it.each(["//evil.com", "https://x.example", "/\\evil.com", "http:evil", "javascript:alert(1)", "", "lop", "/\nfoo"])("từ chối %j", (v) => {
    expect(safeNext(v)).toBe("/");
  });
  it("null, undefined → /", () => {
    expect(safeNext(null)).toBe("/");
    expect(safeNext(undefined)).toBe("/");
  });
});
