"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { checkPracticeAnswerAction } from "@/app/c/ontap-actions";
import type { PracticeQuestion } from "@/server/vocab/practice";

export function PracticeQuiz({ setId, questions }: { setId: string; questions: PracticeQuestion[] }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<{ correct: boolean; correctMeaning: string } | null>(null);
  const [score, setScore] = useState(0);
  const [busy, setBusy] = useState(false);
  const q = questions[i];

  if (!q) {
    return (
      <div className="empty">
        <h2>Bạn trả lời đúng {score}/{questions.length}</h2>
        <p>{score === questions.length ? "Trọn điểm. Thử lại với bộ khác hoặc ôn bằng thẻ để nhớ lâu hơn." : "Luyện lại để các từ còn sai ở lại trong đầu."}</p>
        <div className="result__actions" style={{ justifyContent: "center" }}>
          <Button variant="primary" onClick={() => router.refresh()}>Luyện lại</Button>
          <Link className="btn" href={`/c/${setId}`}>Về bộ từ vựng</Link>
        </div>
      </div>
    );
  }

  const choose = async (meaning: string) => {
    if (result || busy) return;
    setBusy(true); setPicked(meaning);
    try {
      const r = await checkPracticeAnswerAction(q.vocabItemId, meaning);
      setResult(r); if (r.correct) setScore((s) => s + 1);
    } finally { setBusy(false); }
  };
  const next = () => { setI((x) => x + 1); setPicked(null); setResult(null); };

  return (
    <div className="practice">
      <p className="flash__progress">Câu {i + 1}/{questions.length}</p>
      <p className="practice__term" data-testid="practice-term">{q.term}</p>
      <div className="practice__choices" role="group" aria-label="Chọn nghĩa đúng">
        {q.choices.map((c) => {
          const state = !result ? "" : c === result.correctMeaning ? " opt--right" : c === picked ? " opt--wrong" : "";
          return <button key={c} type="button" className={`opt practice__choice${state}`} disabled={!!result || busy} onClick={() => void choose(c)}>{c}</button>;
        })}
      </div>
      {result && (
        <div className={result.correct ? "practice__feedback practice__feedback--ok" : "practice__feedback practice__feedback--bad"} data-testid="feedback" role="status">
          {result.correct ? "✓ Đúng" : `✗ Sai. Đáp án đúng: ${result.correctMeaning}`}
        </div>
      )}
      {result && <Button variant="primary" onClick={next}>{i === questions.length - 1 ? "Xem kết quả" : "Câu tiếp"}</Button>}
    </div>
  );
}
