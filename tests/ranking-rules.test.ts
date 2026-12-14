import { describe, it, expect } from "vitest";
import { RANKING, examPoints } from "@/server/ranking/rules";
import { weekStart, periodStart } from "@/server/ranking/period";

describe("examPoints", () => {
  it.each([
    [4, 4, 5, 25], [2, 4, 20, 50], [10, 10, 100, 100], [1, 3, 6, 10],
    [0, 4, 10, 0], [3, 0, 10, 0], [3, 4, 0, 0],
  ])("(%i/%i, %i câu) → %i", (score, max, q, want) => expect(examPoints(score, max, q)).toBe(want));
  it("không vượt 100 và không âm", () => {
    expect(examPoints(99, 10, 20)).toBe(100);
    expect(examPoints(-5, 10, 20)).toBe(0);
  });
  it("hằng số theo luật", () => {
    expect(RANKING).toMatchObject({ MIN_QUESTIONS_PUBLIC: 5, PER_AUTHOR_CAP: 300, VOCAB_DAILY_CAP: 50, TZ: "Asia/Ho_Chi_Minh" });
  });
});

describe("weekStart (giờ Việt Nam, thứ Hai 00:00)", () => {
  const iso = (s: string) => new Date(s).getTime();
  it("thứ Hai 03:00 → 00:00 cùng ngày", () => expect(weekStart(new Date("2026-12-14T03:00:00+07:00")).getTime()).toBe(iso("2026-12-14T00:00:00+07:00")));
  it("Chủ nhật 23:59:59 → thứ Hai tuần trước", () => expect(weekStart(new Date("2026-12-13T23:59:59+07:00")).getTime()).toBe(iso("2026-12-07T00:00:00+07:00")));
  it("giữa tuần theo UTC", () => expect(weekStart(new Date("2026-12-16T12:00:00Z")).getTime()).toBe(iso("2026-12-14T00:00:00+07:00")));
  it("đúng 00:00 thứ Hai VN là chính nó", () => expect(weekStart(new Date("2026-12-13T17:00:00Z")).getTime()).toBe(iso("2026-12-14T00:00:00+07:00")));
  it("periodStart", () => {
    expect(periodStart("ALL", new Date())).toBeNull();
    expect(periodStart("WEEK", new Date("2026-12-16T12:00:00Z"))?.getTime()).toBe(iso("2026-12-14T00:00:00+07:00"));
  });
});
