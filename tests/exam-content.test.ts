import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser } from "@/server/auth/register";
import { createContent, updateContent, getContent, ContentError, type ContentInput } from "@/server/content/service";
import type { QuestionInput } from "@/server/exams/schema";

let author: User, lang: Language;
const single: QuestionInput = { kind: "SINGLE", prompt: "2+2?", choices: ["3", "4", "5"], correct: ["1"], explanation: "Vì 2+2=4" };
const multi: QuestionInput = { kind: "MULTIPLE", prompt: "Số chẵn?", choices: ["1", "2", "4"], correct: ["1", "2"], points: 2 };
const fill: QuestionInput = { kind: "FILL", prompt: "Mèo tiếng Nhật?", correct: ["猫", "ねこ"] };
const tf: QuestionInput = { kind: "TRUE_FALSE", prompt: "Trái đất tròn", correct: ["true"] };

const exam = (o: Partial<ContentInput> = {}) =>
  createContent(author, { type: "EXAM", title: "Đề 1", body: "", languageId: lang.id, visibility: "PUBLIC", questions: [single, multi, fill], ...o });

beforeEach(async () => {
  await resetDb();
  const u = await registerUser({ email: "a@ex.com", password: "matkhau123", displayName: "A" });
  author = await prisma.user.update({ where: { id: u.id }, data: { createdAt: new Date(Date.now() - 7 * 864e5) } });
  lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
});

const reject = async (p: Promise<unknown>, re?: RegExp) => {
  const e = await p.then(() => null, (x) => x);
  expect(e).toBeInstanceOf(ContentError);
  if (re) expect(e.message).toMatch(re);
};

describe("đề thi", () => {
  it("đề hợp lệ lưu đủ câu và thứ tự, timeLimitSeconds = phút*60", async () => {
    const c = await exam({ timeLimitMinutes: 10 });
    expect(c.timeLimitSeconds).toBe(600);
    const got = await getContent(c.id, author);
    expect(got!.questions.map((q) => q.prompt)).toEqual(["2+2?", "Số chẵn?", "Mèo tiếng Nhật?"]);
    expect(got!.questions.map((q) => q.position)).toEqual([0, 1, 2]);
    expect(got!.questions[1].points).toBe(2);
    expect(got!.showAnswers).toBe(true);
  });

  it("đề không có câu nào bị từ chối", async () => {
    await reject(exam({ questions: [] }));
    await reject(exam({ questions: undefined }));
  });

  it("SINGLE không có đáp án đúng / chỉ số ngoài phạm vi / 1 lựa chọn bị từ chối, thông báo nêu số câu", async () => {
    await reject(exam({ questions: [single, { ...single, correct: [] }] }), /câu 2/i);
    await reject(exam({ questions: [{ ...single, correct: ["7"] }] }), /câu 1/i);
    await reject(exam({ questions: [{ ...single, choices: ["chỉ một"], correct: ["0"] }] }), /câu 1/i);
    await reject(exam({ questions: [{ ...single, correct: ["0", "1"] }] }), /câu 1/i);
  });

  it("MULTIPLE không có đáp án đúng bị từ chối", async () => {
    await reject(exam({ questions: [{ ...multi, correct: [] }] }), /câu 1/i);
    await reject(exam({ questions: [{ ...multi, correct: ["1", "1"] }] }), /câu 1/i);
  });

  it("FILL không có đáp án chấp nhận bị từ chối", async () => {
    await reject(exam({ questions: [{ ...fill, correct: ["  ", ""] }] }), /câu 1/i);
  });

  it("TRUE_FALSE giá trị lạ bị từ chối", async () => {
    await reject(exam({ questions: [{ ...tf, correct: ["maybe"] }] }), /câu 1/i);
  });

  it("101 câu bị từ chối; 100 câu được", async () => {
    await reject(exam({ questions: Array.from({ length: 101 }, () => tf) }));
    await exam({ questions: Array.from({ length: 100 }, () => tf) });
  });

  it("đề bài rỗng hoặc quá dài bị từ chối", async () => {
    await reject(exam({ questions: [{ ...tf, prompt: "   " }] }), /câu 1/i);
    await reject(exam({ questions: [{ ...tf, prompt: "x".repeat(1001) }] }), /câu 1/i);
  });

  it("thời gian 0 hoặc 301 phút bị từ chối, null nghĩa là không giới hạn", async () => {
    await reject(exam({ timeLimitMinutes: 0 }));
    await reject(exam({ timeLimitMinutes: 301 }));
    expect((await exam({ timeLimitMinutes: null })).timeLimitSeconds).toBeNull();
    expect((await exam({ timeLimitMinutes: 300 })).timeLimitSeconds).toBe(18000);
  });

  it("showAnswers=false được lưu", async () => {
    const c = await exam({ showAnswers: false });
    expect((await getContent(c.id, author))!.showAnswers).toBe(false);
  });

  it("sửa đề thay thế toàn bộ câu hỏi", async () => {
    const c = await exam();
    await updateContent(author, c.id, { questions: [tf] });
    const got = await getContent(c.id, author);
    expect(got!.questions.map((q) => q.prompt)).toEqual(["Trái đất tròn"]);
    expect(await prisma.question.count()).toBe(1);
  });

  it("sửa đề chỉ đổi tiêu đề thì giữ nguyên câu hỏi", async () => {
    const c = await exam();
    await updateContent(author, c.id, { title: "Tên mới" });
    expect((await getContent(c.id, author))!.questions).toHaveLength(3);
  });

  it("loại khác EXAM bỏ qua câu hỏi gửi kèm", async () => {
    const c = await createContent(author, { type: "POST", title: "P", body: "", languageId: lang.id, visibility: "PUBLIC", questions: [tf] });
    expect(await prisma.question.count({ where: { contentId: c.id } })).toBe(0);
  });

  it("từ cấm trong câu hỏi làm đề PUBLIC bị giữ chờ duyệt", async () => {
    const c = await exam({ questions: [{ ...tf, prompt: "mua viagra ở đâu" }] });
    expect(c.status).toBe("PENDING_REVIEW");
  });

  it("đề Unicode (日本語, العربية) lưu và đọc lại nguyên vẹn", async () => {
    const c = await exam({ questions: [{ kind: "MULTIPLE", prompt: "日本語 العربية 🙂", choices: ["猫", "مرحبا"], correct: ["0", "1"], explanation: "ภาษาไทย" }] });
    const q = (await getContent(c.id, author))!.questions[0];
    expect(q.prompt).toBe("日本語 العربية 🙂"); expect(q.choices).toEqual(["猫", "مرحبا"]); expect(q.explanation).toBe("ภาษาไทย");
  });
});
