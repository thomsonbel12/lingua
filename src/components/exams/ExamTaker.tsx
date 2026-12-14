"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { saveAnswersAction, submitAttemptAction } from "@/app/thi/actions";
import type { TakingQuestion } from "@/server/exams/attempts";

type Answers = Record<string, string[]>;
type Props = {
  attemptId: string;
  examTitle: string;
  questions: TakingQuestion[];
  savedAnswers: Answers;
  deadlineAt: string | null; // ISO, do máy chủ tính
  serverNow: number;         // đồng hồ máy chủ lúc render, để bù lệch giờ máy khách
};

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
const answered = (a: string[] | undefined, q: TakingQuestion) =>
  !!a && a.length > 0 && (q.kind !== "FILL" || a[0].trim() !== "");

export function ExamTaker({ attemptId, examTitle, questions, savedAnswers, deadlineAt, serverNow }: Props) {
  const [answers, setAnswers] = useState<Answers>(savedAnswers);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const offset = useRef(serverNow - Date.now());
  const dirty = useRef(false);
  const latest = useRef(answers);
  latest.current = answers;
  const submitted = useRef(false);

  const doSubmit = useCallback(async () => {
    if (submitted.current) return;
    submitted.current = true;
    setSubmitting(true);
    await submitAttemptAction(attemptId, latest.current);
  }, [attemptId]);

  // Đồng hồ: hạn do máy chủ định; máy khách chỉ hiển thị và tự nộp khi hết giờ.
  useEffect(() => {
    if (!deadlineAt) return;
    const end = new Date(deadlineAt).getTime();
    const tick = () => {
      const left = end - (Date.now() + offset.current);
      setRemaining(left);
      if (left <= 0) void doSubmit();
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [deadlineAt, doSubmit]);

  // Lưu nháp sau khi ngừng gõ 2 giây, và khi rời tab.
  const flush = useCallback(() => {
    if (!dirty.current || submitted.current) return;
    dirty.current = false;
    void saveAnswersAction(attemptId, latest.current);
  }, [attemptId]);
  useEffect(() => {
    if (!dirty.current) return;
    const id = setTimeout(flush, 2000);
    return () => clearTimeout(id);
  }, [answers, flush]);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", flush); };
  }, [flush]);

  const set = (id: string, value: string[]) => { dirty.current = true; setAnswers((a) => ({ ...a, [id]: value })); };
  const doneCount = useMemo(() => questions.filter((q) => answered(answers[q.id], q)).length, [answers, questions]);
  const missing = questions.length - doneCount;
  const low = remaining !== null && remaining > 0 && remaining <= 60_000;

  return (
    <div className="taker">
      <header className="taker__bar">
        <div>
          <h1 className="taker__title">{examTitle}</h1>
          <p className="taker__progress">
            Đã trả lời {doneCount}/{questions.length}
            <span className="taker__meter" aria-hidden="true"><i style={{ width: `${(doneCount / questions.length) * 100}%` }} /></span>
          </p>
        </div>
        {remaining !== null && (
          <div className={low ? "taker__clock taker__clock--low" : "taker__clock"} role="timer" aria-label="Thời gian còn lại">
            <span>Còn</span> <strong>{fmt(remaining)}</strong>
          </div>
        )}
      </header>
      {low && <p className="taker__warn" role="status">Còn dưới 1 phút. Bài sẽ tự nộp khi hết giờ.</p>}

      <form className="taker__form" onSubmit={(e) => { e.preventDefault(); if (missing > 0) setConfirming(true); else void doSubmit(); }}>
        {questions.map((q, i) => {
          const n = i + 1; const a = answers[q.id] ?? [];
          return (
            <fieldset className="q-take" key={q.id}>
              <legend><span className="q-take__no">Câu {n}</span> <span className="q-take__pts">{q.points} điểm</span></legend>
              <p className="q-take__prompt">{q.prompt}</p>
              {q.kind === "SINGLE" && q.choices.map((c, m) => (
                <label className="opt" key={m}><input type="radio" name={`q-${q.id}`} checked={a[0] === String(m)} onChange={() => set(q.id, [String(m)])} /><span>{c}</span></label>
              ))}
              {q.kind === "MULTIPLE" && (
                <>
                  <p className="field__hint">Chọn tất cả đáp án đúng.</p>
                  {q.choices.map((c, m) => (
                    <label className="opt" key={m}><input type="checkbox" checked={a.includes(String(m))} onChange={(e) => set(q.id, e.target.checked ? [...a, String(m)] : a.filter((x) => x !== String(m)))} /><span>{c}</span></label>
                  ))}
                </>
              )}
              {q.kind === "TRUE_FALSE" && (
                <div className="q-tf">
                  {(["true", "false"] as const).map((v) => (
                    <label className="opt opt--pill" key={v}><input type="radio" name={`q-${q.id}`} checked={a[0] === v} onChange={() => set(q.id, [v])} /><span>{v === "true" ? "Đúng" : "Sai"}</span></label>
                  ))}
                </div>
              )}
              {q.kind === "FILL" && (
                <input className="input" aria-label={`Trả lời câu ${n}`} autoComplete="off" autoCapitalize="off" spellCheck={false} value={a[0] ?? ""} onChange={(e) => set(q.id, [e.target.value])} />
              )}
            </fieldset>
          );
        })}

        {confirming ? (
          <div className="confirm" role="alertdialog" aria-label="Xác nhận nộp bài">
            <p>Còn {missing} câu chưa trả lời. Câu bỏ trống tính 0 điểm.</p>
            <div className="confirm__actions">
              <Button type="button" onClick={() => setConfirming(false)}>Quay lại làm tiếp</Button>
              <Button type="button" variant="danger" disabled={submitting} onClick={() => void doSubmit()}>Vẫn nộp bài</Button>
            </div>
          </div>
        ) : (
          <div className="taker__submit"><Button type="submit" variant="primary" disabled={submitting}>Nộp bài</Button></div>
        )}
      </form>
    </div>
  );
}
