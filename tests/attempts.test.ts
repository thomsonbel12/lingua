import { describe, it, expect, beforeEach } from "vitest";
import type { User, Language, Content } from "@prisma/client";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { registerUser } from "@/server/auth/register";
import { createContent, updateContent } from "@/server/content/service";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { startAttempt, getAttemptForTaking, saveAnswers, submitAttempt, getAttemptResult, listMyAttempts } from "@/server/exams/attempts";

let author: User, taker: User, other: User, lang: Language, exam: Content;
let qid: string[];

async function mk(email: string) {
  const u = await registerUser({ email, password: "matkhau123", displayName: email });
  return prisma.user.update({ where: { id: u.id }, data: { createdAt: new Date(Date.now() - 7 * 864e5) } });
}
const makeExam = (o: object = {}) =>
  createContent(author, {
    type: "EXAM", title: `Đề ${Math.random()}`, body: "", languageId: lang.id, visibility: "PUBLIC", timeLimitMinutes: 10,
    questions: [
      { kind: "SINGLE", prompt: "Q1", choices: ["a", "b"], correct: ["1"], explanation: "Lời giải 1", points: 2 },
      { kind: "FILL", prompt: "Q2", correct: ["猫"], explanation: "Lời giải 2" },
      { kind: "TRUE_FALSE", prompt: "Q3", correct: ["true"] },
    ],
    ...o,
  });
const loadIds = async (id: string) => (await prisma.question.findMany({ where: { contentId: id }, orderBy: { position: "asc" } })).map((q) => q.id);
const allRight = () => ({ [qid[0]]: ["1"], [qid[1]]: ["猫"], [qid[2]]: ["true"] });

beforeEach(async () => {
  await resetDb();
  author = await mk("author@ex.com"); taker = await mk("taker@ex.com"); other = await mk("other@ex.com");
  lang = await prisma.language.create({ data: { code: "ja", name: "Tiếng Nhật", status: "APPROVED" } });
  exam = await makeExam(); qid = await loadIds(exam.id);
});

describe("bắt đầu làm bài", () => {
  it("startAttempt chụp câu hỏi; sửa đề sau đó không đổi bản chụp", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    await updateContent(author, exam.id, { questions: [{ kind: "TRUE_FALSE", prompt: "Khác hẳn", correct: ["false"] }] });
    const view = await getAttemptForTaking(taker, attemptId);
    expect(view.questions.map((q) => q.prompt)).toEqual(["Q1", "Q2", "Q3"]);
  });

  it("startAttempt lần hai khi còn dở trả cùng attemptId", async () => {
    const a = await startAttempt(taker, exam.id); const b = await startAttempt(taker, exam.id);
    expect(b.attemptId).toBe(a.attemptId);
  });

  it("lượt quá hạn bị ABANDONED và tạo lượt mới", async () => {
    const a = await startAttempt(taker, exam.id);
    await prisma.attempt.update({ where: { id: a.attemptId }, data: { deadlineAt: new Date(Date.now() - 60_000) } });
    const b = await startAttempt(taker, exam.id);
    expect(b.attemptId).not.toBe(a.attemptId);
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: a.attemptId } })).status).toBe("ABANDONED");
  });

  it("deadlineAt = bắt đầu + giới hạn; đề không giới hạn thì null", async () => {
    const a = await startAttempt(taker, exam.id);
    const row = await prisma.attempt.findUniqueOrThrow({ where: { id: a.attemptId } });
    expect(row.deadlineAt!.getTime() - row.startedAt.getTime()).toBe(600_000);
    const free = await makeExam({ timeLimitMinutes: null });
    const f = await startAttempt(taker, free.id);
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: f.attemptId } })).deadlineAt).toBeNull();
  });

  it("startAttempt trên đề PRIVATE của người khác, hoặc không phải EXAM, ném NotFoundError", async () => {
    const priv = await makeExam({ visibility: "PRIVATE" });
    await expect(startAttempt(taker, priv.id)).rejects.toBeInstanceOf(NotFoundError);
    const post = await createContent(author, { type: "POST", title: "P", body: "", languageId: lang.id, visibility: "PUBLIC" });
    await expect(startAttempt(taker, post.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(startAttempt(taker, "khong-co")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("tác giả làm đề của chính mình được và lượt vẫn được lưu", async () => {
    const { attemptId } = await startAttempt(author, exam.id);
    const r = await submitAttempt(author, attemptId, allRight());
    expect(r.score).toBe(4);
    expect(await prisma.attempt.count({ where: { userId: author.id, status: "SUBMITTED" } })).toBe(1);
  });
});

describe("không lộ đáp án", () => {
  it("getAttemptForTaking không chứa correct và explanation", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    const json = JSON.stringify(await getAttemptForTaking(taker, attemptId));
    expect(json).not.toContain("Lời giải");
    expect(json).not.toContain("correct");
    expect(json).not.toContain("explanation");
    expect(json).not.toContain("猫");
  });
});

describe("quyền sở hữu", () => {
  it("người khác xem / lưu / nộp lượt của tôi bị ForbiddenError", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    await expect(getAttemptForTaking(other, attemptId)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(saveAnswers(other, attemptId, {})).rejects.toBeInstanceOf(ForbiddenError);
    await expect(submitAttempt(other, attemptId, {})).rejects.toBeInstanceOf(ForbiddenError);
    await submitAttempt(taker, attemptId, allRight());
    await expect(getAttemptResult(other, attemptId)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("lượt không tồn tại ném NotFoundError", async () => {
    await expect(getAttemptForTaking(taker, "khong-co")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("lượt đã nộp không còn mở để làm", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    await submitAttempt(taker, attemptId, {});
    await expect(getAttemptForTaking(taker, attemptId)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("nộp bài", () => {
  it("chấm đúng điểm theo bản chụp, kể cả khi đề đã bị sửa hoặc xóa câu", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    await updateContent(author, exam.id, { questions: [{ kind: "TRUE_FALSE", prompt: "Khác", correct: ["false"] }] });
    const r = await submitAttempt(taker, attemptId, allRight());
    expect(r.score).toBe(4); expect(r.maxScore).toBe(4);
    expect(r.items.map((i) => i.question.prompt)).toEqual(["Q1", "Q2", "Q3"]);
  });

  it("điểm một phần: sai một câu", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    const r = await submitAttempt(taker, attemptId, { ...allRight(), [qid[1]]: ["chó"] });
    expect(r.score).toBe(3);
    expect(r.items.map((i) => i.correct)).toEqual([true, false, true]);
  });

  it("nộp hai lần: lần hai trả cùng điểm, không đổi submittedAt, không chấm lại", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    const r1 = await submitAttempt(taker, attemptId, allRight());
    const r2 = await submitAttempt(taker, attemptId, {});
    expect(r2.score).toBe(r1.score);
    expect(r2.submittedAt.getTime()).toBe(r1.submittedAt.getTime());
  });

  it("nộp song song hai lần chỉ chấm một lần", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    const [a, b] = await Promise.all([submitAttempt(taker, attemptId, allRight()), submitAttempt(taker, attemptId, allRight())]);
    expect(a.score).toBe(b.score);
    expect(await prisma.attempt.count({ where: { status: "SUBMITTED" } })).toBe(1);
  });

  it("trong hạn: late=false; sau hạn+15s: vẫn chấm, late=true; trong 15s du di: late=false", async () => {
    const set = async (ms: number) => {
      const { attemptId } = await startAttempt(taker, exam.id);
      await prisma.attempt.update({ where: { id: attemptId }, data: { deadlineAt: new Date(Date.now() + ms) } });
      return submitAttempt(taker, attemptId, allRight());
    };
    expect((await set(60_000)).late).toBe(false);
    expect((await set(-5_000)).late).toBe(false);
    const late = await set(-20_000);
    expect(late.late).toBe(true); expect(late.score).toBe(4);
  });

  it("đề không giới hạn thời gian không bao giờ late", async () => {
    const free = await makeExam({ timeLimitMinutes: null }); const ids = await loadIds(free.id);
    const { attemptId } = await startAttempt(taker, free.id);
    await prisma.attempt.update({ where: { id: attemptId }, data: { startedAt: new Date(Date.now() - 864e5) } });
    expect((await submitAttempt(taker, attemptId, { [ids[0]]: ["1"] })).late).toBe(false);
  });

  it("id câu lạ và đáp án sai kiểu trong answers bị bỏ qua", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    const r = await submitAttempt(taker, attemptId, { ...allRight(), "câu-lạ": ["1"], [qid[2]]: "true" as never });
    expect(r.score).toBe(3);
  });

  it("đề tắt showAnswers: kết quả không có correctAnswer/explanation", async () => {
    const e = await makeExam({ showAnswers: false }); const { attemptId } = await startAttempt(taker, e.id);
    const r = await submitAttempt(taker, attemptId, {});
    expect(JSON.stringify(r)).not.toContain("Lời giải");
    expect(r.showAnswers).toBe(false);
    for (const i of r.items) { expect(i.correctAnswer).toBeUndefined(); expect(i.explanation).toBeUndefined(); }
  });

  it("đề bật showAnswers: có đáp án đúng và lời giải", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    const r = await submitAttempt(taker, attemptId, {});
    expect(r.items[0].correctAnswer).toEqual(["1"]); expect(r.items[0].explanation).toBe("Lời giải 1");
    expect(r.items[1].correctAnswer).toEqual(["猫"]);
  });
});

describe("lưu nháp và lịch sử", () => {
  it("saveAnswers lưu và getAttemptForTaking trả lại savedAnswers; câu lạ bị bỏ", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    await saveAnswers(taker, attemptId, { [qid[0]]: ["0"], "lạ": ["x"] });
    expect((await getAttemptForTaking(taker, attemptId)).savedAnswers).toEqual({ [qid[0]]: ["0"] });
  });

  it("saveAnswers sau hạn+du di không ghi", async () => {
    const { attemptId } = await startAttempt(taker, exam.id);
    await prisma.attempt.update({ where: { id: attemptId }, data: { deadlineAt: new Date(Date.now() - 60_000) } });
    await saveAnswers(taker, attemptId, { [qid[0]]: ["0"] });
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } })).answers).toBeNull();
  });

  it("listMyAttempts chỉ liệt kê lượt đã nộp của tôi, mới nhất trước", async () => {
    const a = await startAttempt(taker, exam.id); await submitAttempt(taker, a.attemptId, allRight());
    const b = await startAttempt(taker, exam.id); await submitAttempt(taker, b.attemptId, {});
    await startAttempt(taker, exam.id); // đang dở
    const o = await startAttempt(other, exam.id); await submitAttempt(other, o.attemptId, {});
    const list = await listMyAttempts(taker, exam.id);
    expect(list.map((x) => x.attemptId)).toEqual([b.attemptId, a.attemptId]);
    expect(list.map((x) => x.score)).toEqual([0, 4]);
  });
});
