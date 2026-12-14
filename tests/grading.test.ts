import { describe, it, expect } from "vitest";
import { gradeQuestion, gradeAttempt, normalizeAnswer, type SnapshotQuestion } from "@/server/exams/grading";

const q = (o: Partial<SnapshotQuestion>): SnapshotQuestion => ({
  id: "q1", kind: "SINGLE", prompt: "?", choices: ["a", "b", "c"], correct: ["1"], explanation: null, points: 1, ...o,
});

describe("gradeQuestion", () => {
  it("SINGLE đúng / sai / bỏ trống", () => {
    expect(gradeQuestion(q({}), ["1"])).toEqual({ correct: true, earned: 1 });
    expect(gradeQuestion(q({}), ["0"])).toEqual({ correct: false, earned: 0 });
    expect(gradeQuestion(q({}), [])).toEqual({ correct: false, earned: 0 });
    expect(gradeQuestion(q({}), undefined)).toEqual({ correct: false, earned: 0 });
    expect(gradeQuestion(q({}), ["1", "2"]).correct).toBe(false);
  });

  it("MULTIPLE chỉ đúng khi tập chọn bằng đúng tập đáp án (thiếu, thừa đều sai, thứ tự không quan trọng)", () => {
    const m = q({ kind: "MULTIPLE", correct: ["0", "2"], points: 3 });
    expect(gradeQuestion(m, ["2", "0"])).toEqual({ correct: true, earned: 3 });
    expect(gradeQuestion(m, ["0"]).correct).toBe(false);
    expect(gradeQuestion(m, ["0", "1", "2"]).correct).toBe(false);
    expect(gradeQuestion(m, ["0", "0", "2"]).correct).toBe(true);
  });

  it("TRUE_FALSE", () => {
    const t = q({ kind: "TRUE_FALSE", correct: ["true"], choices: [] });
    expect(gradeQuestion(t, ["true"]).correct).toBe(true);
    expect(gradeQuestion(t, ["false"]).correct).toBe(false);
  });

  it("FILL: hoa/thường, khoảng trắng thừa, nhiều đáp án chấp nhận", () => {
    const f = q({ kind: "FILL", correct: ["Hello", "Hi there"], choices: [] });
    expect(gradeQuestion(f, ["  hello "]).correct).toBe(true);
    expect(gradeQuestion(f, ["HI   THERE"]).correct).toBe(true);
    expect(gradeQuestion(f, ["hey"]).correct).toBe(false);
    expect(gradeQuestion(f, [""]).correct).toBe(false);
  });

  it("FILL: é dựng sẵn bằng é tổ hợp là đúng", () => {
    const f = q({ kind: "FILL", correct: ["café"], choices: [] });
    expect(gradeQuestion(f, ["café"]).correct).toBe(true);
  });

  it("FILL: chữ rộng toàn góc 'ＡＢＣ' đúng với 'abc'", () => {
    expect(gradeQuestion(q({ kind: "FILL", correct: ["abc"], choices: [] }), ["ＡＢＣ"]).correct).toBe(true);
  });

  it("FILL: 'ma' sai khi đáp án là 'mà'", () => {
    const f = q({ kind: "FILL", correct: ["mà"], choices: [] });
    expect(gradeQuestion(f, ["ma"]).correct).toBe(false);
    expect(gradeQuestion(f, ["MÀ"]).correct).toBe(true);
  });

  it("FILL tiếng Nhật 'ねこ' không khớp 'ネコ'", () => {
    const f = q({ kind: "FILL", correct: ["ねこ"], choices: [] });
    expect(gradeQuestion(f, ["ネコ"]).correct).toBe(false);
    expect(gradeQuestion(f, ["ねこ"]).correct).toBe(true);
  });
});

describe("normalizeAnswer", () => {
  it("giữ dấu tiếng Việt, gộp khoảng trắng, hạ chữ thường", () => {
    expect(normalizeAnswer("  Xin   CHÀO ")).toBe("xin chào");
  });
});

describe("gradeAttempt", () => {
  const qs = [q({ id: "a", points: 2 }), q({ id: "b", kind: "FILL", correct: ["x"], choices: [], points: 3 })];
  it("cộng điểm theo points từng câu, maxScore là tổng points", () => {
    const r = gradeAttempt(qs, { a: ["1"], b: ["x"] });
    expect(r.score).toBe(5); expect(r.maxScore).toBe(5);
    expect(r.perQuestion.map((p) => p.correct)).toEqual([true, true]);
  });
  it("câu không có trong answers tính sai, không ném lỗi", () => {
    const r = gradeAttempt(qs, { a: ["1"] });
    expect(r.score).toBe(2); expect(r.maxScore).toBe(5);
    expect(r.perQuestion[1]).toEqual({ questionId: "b", correct: false, earned: 0 });
  });
});
