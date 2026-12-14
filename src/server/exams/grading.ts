import type { QuestionKind } from "@prisma/client";

export type SnapshotQuestion = {
  id: string;
  kind: QuestionKind;
  prompt: string;
  choices: string[];
  correct: string[];
  explanation: string | null;
  points: number;
};

/** SINGLE/MULTIPLE: chỉ số lựa chọn; TRUE_FALSE: "true"/"false"; FILL: [chuỗi nhập]. */
export type Answer = string[];

/** NFKC (gộp dạng Unicode, chữ rộng), bỏ khoảng trắng thừa, hạ chữ thường. Giữ nguyên dấu. */
export function normalizeAnswer(s: string): string {
  return s.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("und");
}

const toSet = (xs: string[]) => new Set(xs);
const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));

function isCorrect(q: SnapshotQuestion, answer: Answer | undefined): boolean {
  if (!answer || answer.length === 0) return false;
  switch (q.kind) {
    case "SINGLE":
      return answer.length === 1 && q.correct.length === 1 && answer[0] === q.correct[0];
    case "MULTIPLE":
      return sameSet(toSet(answer), toSet(q.correct));
    case "TRUE_FALSE":
      return answer.length === 1 && answer[0] === q.correct[0];
    case "FILL": {
      const given = normalizeAnswer(answer[0] ?? "");
      return given !== "" && q.correct.some((c) => normalizeAnswer(c) === given);
    }
  }
}

export function gradeQuestion(q: SnapshotQuestion, answer: Answer | undefined): { correct: boolean; earned: number } {
  const correct = isCorrect(q, answer);
  return { correct, earned: correct ? q.points : 0 };
}

export function gradeAttempt(questions: SnapshotQuestion[], answers: Record<string, Answer>) {
  const perQuestion = questions.map((q) => ({ questionId: q.id, ...gradeQuestion(q, answers[q.id]) }));
  return {
    score: perQuestion.reduce((n, p) => n + p.earned, 0),
    maxScore: questions.reduce((n, q) => n + q.points, 0),
    perQuestion,
  };
}
