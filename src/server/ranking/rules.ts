/** Luật tính điểm xếp hạng. Mọi hằng số nằm ở đây; truy vấn SQL nhận chúng làm tham số. */
export const RANKING = {
  MIN_QUESTIONS_PUBLIC: 5,
  QUESTION_WEIGHT: 5,
  MAX_WEIGHTED_QUESTIONS: 20,
  PER_AUTHOR_CAP: 300,
  VOCAB_DAILY_CAP: 50,
  TZ: "Asia/Ho_Chi_Minh",
} as const;

/** Điểm một đề: round(tỉ lệ × 5 × min(số câu, 20)), 0..100. */
export function examPoints(score: number, maxScore: number, questionCount: number): number {
  if (maxScore <= 0 || questionCount <= 0 || score <= 0) return 0;
  const ratio = Math.min(score / maxScore, 1);
  return Math.round(ratio * RANKING.QUESTION_WEIGHT * Math.min(questionCount, RANKING.MAX_WEIGHTED_QUESTIONS));
}
