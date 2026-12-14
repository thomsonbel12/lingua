import Link from "next/link";
import type { AttemptResult } from "@/server/exams/attempts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { startExamAction } from "@/app/thi/actions";

type Item = AttemptResult["items"][number];

function describe(q: Item["question"], a: string[] | undefined): string {
  if (!a || a.length === 0 || (q.kind === "FILL" && !a[0]?.trim())) return "Chưa trả lời";
  if (q.kind === "TRUE_FALSE") return a[0] === "true" ? "Đúng" : "Sai";
  if (q.kind === "FILL") return a[0];
  return a.map((i) => q.choices[Number(i)] ?? "?").join(", ");
}

export function ResultView({ result }: { result: AttemptResult }) {
  const pct = result.maxScore ? Math.round((result.score / result.maxScore) * 100) : 0;
  return (
    <div className="result">
      <header className="result__head">
        <p className="result__label">Kết quả: {result.examTitle}</p>
        <p className="result__score" data-testid="score">{result.score}/{result.maxScore}</p>
        <p className="result__pct">{pct}% số điểm {result.late && <Badge tone="marker">Nộp trễ</Badge>}</p>
        <div className="result__actions">
          <form action={startExamAction.bind(null, result.examId)}><Button type="submit" variant="primary">Làm lại</Button></form>
          <Link className="btn" href={`/c/${result.examId}`}>Về bộ đề</Link>
        </div>
      </header>

      <ol className="result__list">
        {result.items.map((it, i) => (
          <li className={it.correct ? "result-item result-item--ok" : "result-item result-item--bad"} key={it.question.id}>
            <div className="result-item__head">
              <span className="result-item__no">Câu {i + 1}</span>
              <span className="result-item__mark">{it.correct ? "✓ Đúng" : "✗ Sai"}</span>
              <span className="result-item__pts">{it.earned}/{it.question.points} điểm</span>
            </div>
            <p className="result-item__prompt">{it.question.prompt}</p>
            <p><span className="field__hint">Bạn trả lời: </span><strong>{describe(it.question, it.yourAnswer)}</strong></p>
            {result.showAnswers && it.correctAnswer && !it.correct && (
              <p><span className="field__hint">Đáp án đúng: </span><strong>{it.question.kind === "FILL" ? it.correctAnswer.join(" hoặc ") : describe(it.question, it.correctAnswer)}</strong></p>
            )}
            {result.showAnswers && it.correctAnswer && it.correct && it.question.kind === "FILL" && it.correctAnswer.length > 1 && (
              <p><span className="field__hint">Đáp án đúng: </span><strong>{it.correctAnswer.join(" hoặc ")}</strong></p>
            )}
            {result.showAnswers && it.explanation && <p className="result-item__why">{it.explanation}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
