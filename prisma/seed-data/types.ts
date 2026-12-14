export type Word = { term: string; meaning: string; pronunciation?: string; example?: string };
export type VocabSetSeed = { title: string; body: string; words: Word[] };
export type LessonSeed = { title: string; body: string };
export type Q =
  | { kind: "SINGLE"; prompt: string; choices: string[]; correct: number; explanation: string }
  | { kind: "MULTIPLE"; prompt: string; choices: string[]; correct: number[]; explanation: string }
  | { kind: "TRUE_FALSE"; prompt: string; correct: boolean; explanation: string }
  | { kind: "FILL"; prompt: string; correct: string[]; explanation: string };
export type ExamSeed = { title: string; body: string; timeLimitSeconds?: number; questions: Q[] };
export type LanguageSeed = { code: string; vocab: VocabSetSeed[]; lessons: LessonSeed[]; exams: ExamSeed[] };

export const single = (prompt: string, choices: string[], correct: number, explanation: string): Q => ({ kind: "SINGLE", prompt, choices, correct, explanation });
export const multi = (prompt: string, choices: string[], correct: number[], explanation: string): Q => ({ kind: "MULTIPLE", prompt, choices, correct, explanation });
export const tf = (prompt: string, correct: boolean, explanation: string): Q => ({ kind: "TRUE_FALSE", prompt, correct, explanation });
export const fill = (prompt: string, correct: string[], explanation: string): Q => ({ kind: "FILL", prompt, correct, explanation });
export const w = (term: string, pronunciation: string, meaning: string, example?: string): Word => ({ term, pronunciation, meaning, example });
