import type { QuestionKind } from "@prisma/client";
import { ContentError } from "@/server/errors";

export type QuestionInput = {
  kind: QuestionKind;
  prompt: string;
  choices?: string[];
  correct: string[];
  explanation?: string;
  points?: number;
};

export const MAX_QUESTIONS = 100;
export const MAX_CHOICES = 10;
export const MAX_PROMPT = 1000;
export const MAX_TIME_MINUTES = 300;

const bad = (n: number, msg: string) => new ContentError("INVALID_QUESTION", `Câu ${n}: ${msg}`);

/** Làm sạch và kiểm tra danh sách câu hỏi; ném ContentError (thông báo tiếng Việt nêu số câu). */
export type ValidQuestion = { kind: QuestionKind; prompt: string; choices: string[]; correct: string[]; points: number; explanation?: string };

export function validateQuestions(questions: QuestionInput[] | undefined): ValidQuestion[] {
  if (!questions || questions.length === 0) throw new ContentError("INVALID_QUESTION", "Đề thi cần ít nhất một câu hỏi");
  if (questions.length > MAX_QUESTIONS) throw new ContentError("INVALID_QUESTION", `Một đề tối đa ${MAX_QUESTIONS} câu`);

  return questions.map((raw, i) => {
    const n = i + 1;
    const prompt = (raw.prompt ?? "").trim();
    if (!prompt) throw bad(n, "hãy nhập đề bài");
    if (prompt.length > MAX_PROMPT) throw bad(n, `đề bài tối đa ${MAX_PROMPT} ký tự`);
    const points = raw.points ?? 1;
    if (!Number.isInteger(points) || points < 1 || points > 100) throw bad(n, "điểm phải từ 1 đến 100");
    const explanation = raw.explanation?.trim() || undefined;
    let choices: string[] = [];
    let correct: string[];

    switch (raw.kind) {
      case "SINGLE":
      case "MULTIPLE": {
        choices = (raw.choices ?? []).map((c) => c.trim()).filter(Boolean);
        if (choices.length < 2) throw bad(n, "cần ít nhất 2 lựa chọn");
        if (choices.length > MAX_CHOICES) throw bad(n, `tối đa ${MAX_CHOICES} lựa chọn`);
        correct = raw.correct.map(String);
        const valid = correct.every((c) => /^\d+$/.test(c) && Number(c) < choices.length);
        if (!valid || new Set(correct).size !== correct.length) throw bad(n, "đáp án đúng không hợp lệ");
        if (raw.kind === "SINGLE" && correct.length !== 1) throw bad(n, "cần chọn đúng một đáp án đúng");
        if (raw.kind === "MULTIPLE" && correct.length < 1) throw bad(n, "cần chọn ít nhất một đáp án đúng");
        break;
      }
      case "TRUE_FALSE":
        correct = raw.correct.map(String);
        if (correct.length !== 1 || !["true", "false"].includes(correct[0])) throw bad(n, "hãy chọn Đúng hoặc Sai");
        break;
      case "FILL":
        correct = raw.correct.map((c) => c.trim()).filter(Boolean);
        if (correct.length < 1) throw bad(n, "cần ít nhất một đáp án được chấp nhận");
        break;
      default:
        throw bad(n, "loại câu hỏi không hợp lệ");
    }
    return { kind: raw.kind, prompt, choices, correct, points, explanation };
  });
}

export function validateTimeLimit(minutes: number | null | undefined): number | null {
  if (minutes === null || minutes === undefined) return null;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_TIME_MINUTES) {
    throw new ContentError("INVALID_TIME", `Thời gian làm bài từ 1 đến ${MAX_TIME_MINUTES} phút`);
  }
  return minutes * 60;
}

export const questionsText = (qs: { prompt: string; choices?: string[]; correct: string[]; explanation?: string | null }[]) =>
  qs.map((q) => `${q.prompt} ${(q.choices ?? []).join(" ")} ${q.explanation ?? ""}`).join("\n");
