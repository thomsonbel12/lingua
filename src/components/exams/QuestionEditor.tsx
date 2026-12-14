"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { QuestionInput } from "@/server/exams/schema";

type Kind = QuestionInput["kind"];
type Q = {
  key: number; kind: Kind; prompt: string;
  choices: string[]; picked: number[]; tf: "true" | "false" | "";
  fills: string[]; explanation: string; points: number;
};

const KIND_LABEL: Record<Kind, string> = {
  SINGLE: "Một đáp án", MULTIPLE: "Nhiều đáp án", FILL: "Điền từ", TRUE_FALSE: "Đúng / Sai",
};

const blank = (key: number, kind: Kind = "SINGLE"): Q => ({
  key, kind, prompt: "", choices: ["", ""], picked: [], tf: "", fills: [""], explanation: "", points: 1,
});

function fromInput(q: QuestionInput, key: number): Q {
  const base = blank(key, q.kind);
  base.prompt = q.prompt; base.explanation = q.explanation ?? ""; base.points = q.points ?? 1;
  if (q.kind === "SINGLE" || q.kind === "MULTIPLE") { base.choices = q.choices?.length ? [...q.choices] : ["", ""]; base.picked = q.correct.map(Number); }
  if (q.kind === "TRUE_FALSE") base.tf = (q.correct[0] as "true" | "false") ?? "";
  if (q.kind === "FILL") base.fills = q.correct.length ? [...q.correct] : [""];
  return base;
}

/** Chuyển trạng thái soạn thảo thành dữ liệu gửi máy chủ; bỏ lựa chọn rỗng và đánh số lại đáp án đúng. */
export function serialize(qs: Q[]): QuestionInput[] {
  return qs.map((q) => {
    const common = { prompt: q.prompt, explanation: q.explanation || undefined, points: q.points };
    if (q.kind === "FILL") return { ...common, kind: q.kind, correct: q.fills };
    if (q.kind === "TRUE_FALSE") return { ...common, kind: q.kind, correct: q.tf ? [q.tf] : [] };
    const keep = q.choices.map((c, i) => ({ c, i })).filter((x) => x.c.trim() !== "");
    const remap = new Map(keep.map((x, newIdx) => [x.i, newIdx]));
    const correct = q.picked.filter((i) => remap.has(i)).map((i) => String(remap.get(i)));
    return { ...common, kind: q.kind, choices: keep.map((x) => x.c), correct };
  });
}

export function QuestionEditor({ initial }: { initial?: QuestionInput[] }) {
  const nextKey = useRef(1000);
  const [qs, setQs] = useState<Q[]>(initial?.length ? initial.map(fromInput) : [blank(0)]);
  const patch = (key: number, p: Partial<Q>) => setQs((xs) => xs.map((q) => (q.key === key ? { ...q, ...p } : q)));
  const move = (i: number, d: -1 | 1) => setQs((xs) => { const c = [...xs]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c; });

  return (
    <div className="questions">
      <input type="hidden" name="questions" value={JSON.stringify(serialize(qs))} />
      {qs.map((q, i) => {
        const n = i + 1;
        return (
          <fieldset className="q-card" key={q.key}>
            <legend>Câu {n}</legend>
            <div className="q-card__top">
              <div className="field">
                <label className="field__label" htmlFor={`kind-${q.key}`}>{`Loại câu ${n}`}</label>
                <select id={`kind-${q.key}`} className="select" value={q.kind} onChange={(e) => patch(q.key, { ...blank(q.key, e.target.value as Kind), prompt: q.prompt, explanation: q.explanation, points: q.points })}>
                  {(Object.keys(KIND_LABEL) as Kind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field__label" htmlFor={`pts-${q.key}`}>{`Điểm câu ${n}`}</label>
                <input id={`pts-${q.key}`} className="input" type="number" min={1} max={100} value={q.points} onChange={(e) => patch(q.key, { points: Number(e.target.value) })} />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor={`prompt-${q.key}`}>{`Đề bài câu ${n}`}</label>
              <textarea id={`prompt-${q.key}`} className="textarea q-card__prompt" value={q.prompt} maxLength={1000} onChange={(e) => patch(q.key, { prompt: e.target.value })} />
            </div>

            {(q.kind === "SINGLE" || q.kind === "MULTIPLE") && (
              <div className="q-choices">
                {q.choices.map((c, m) => (
                  <div className="q-choice" key={m}>
                    <input
                      className="q-choice__pick" type={q.kind === "SINGLE" ? "radio" : "checkbox"} name={`pick-${q.key}`}
                      aria-label={`Đáp án đúng là lựa chọn ${m + 1} của câu ${n}`}
                      checked={q.picked.includes(m)}
                      onChange={(e) => patch(q.key, { picked: q.kind === "SINGLE" ? [m] : e.target.checked ? [...q.picked, m] : q.picked.filter((x) => x !== m) })}
                    />
                    <input className="input" aria-label={`Nội dung lựa chọn ${m + 1} của câu ${n}`} placeholder={`Lựa chọn ${m + 1}`} value={c}
                      onChange={(e) => patch(q.key, { choices: q.choices.map((x, j) => (j === m ? e.target.value : x)) })} />
                    <Button type="button" variant="quiet" small aria-label={`Xóa lựa chọn ${m + 1} của câu ${n}`} disabled={q.choices.length <= 2}
                      onClick={() => patch(q.key, { choices: q.choices.filter((_, j) => j !== m), picked: q.picked.filter((x) => x !== m).map((x) => (x > m ? x - 1 : x)) })}>Xóa</Button>
                  </div>
                ))}
                {q.choices.length < 10 && (
                  <Button type="button" small aria-label={`Thêm lựa chọn câu ${n}`} onClick={() => patch(q.key, { choices: [...q.choices, ""] })}>Thêm lựa chọn</Button>
                )}
              </div>
            )}

            {q.kind === "TRUE_FALSE" && (
              <div className="q-tf" role="radiogroup" aria-label={`Đáp án câu ${n}`}>
                {(["true", "false"] as const).map((v) => (
                  <label key={v} className="chip q-tf__opt">
                    <input type="radio" name={`tf-${q.key}`} checked={q.tf === v} onChange={() => patch(q.key, { tf: v })} aria-label={`Câu ${n} ${v === "true" ? "đúng" : "sai"}`} />
                    {v === "true" ? "Đúng" : "Sai"}
                  </label>
                ))}
              </div>
            )}

            {q.kind === "FILL" && (
              <div className="q-choices">
                {q.fills.map((f, m) => (
                  <div className="q-choice q-choice--fill" key={m}>
                    <input className="input" aria-label={`Đáp án chấp nhận ${m + 1} của câu ${n}`} placeholder={`Đáp án chấp nhận ${m + 1}`} value={f}
                      onChange={(e) => patch(q.key, { fills: q.fills.map((x, j) => (j === m ? e.target.value : x)) })} />
                    <Button type="button" variant="quiet" small aria-label={`Xóa đáp án ${m + 1} của câu ${n}`} disabled={q.fills.length <= 1}
                      onClick={() => patch(q.key, { fills: q.fills.filter((_, j) => j !== m) })}>Xóa</Button>
                  </div>
                ))}
                <Button type="button" small aria-label={`Thêm đáp án câu ${n}`} onClick={() => patch(q.key, { fills: [...q.fills, ""] })}>Thêm đáp án</Button>
                <p className="field__hint">Không phân biệt hoa/thường và khoảng trắng thừa, nhưng phân biệt dấu.</p>
              </div>
            )}

            <div className="field">
              <label className="field__label" htmlFor={`exp-${q.key}`}>{`Lời giải câu ${n}`}</label>
              <textarea id={`exp-${q.key}`} className="textarea q-card__explain" value={q.explanation} onChange={(e) => patch(q.key, { explanation: e.target.value })} />
              <span className="field__hint">Không bắt buộc. Chỉ hiện sau khi nộp bài nếu đề cho xem đáp án.</span>
            </div>

            <div className="vocab-editor__tools">
              <Button type="button" variant="quiet" small aria-label={`Chuyển câu ${n} lên`} disabled={i === 0} onClick={() => move(i, -1)}>Lên</Button>
              <Button type="button" variant="quiet" small aria-label={`Chuyển câu ${n} xuống`} disabled={i === qs.length - 1} onClick={() => move(i, 1)}>Xuống</Button>
              <Button type="button" variant="quiet" small aria-label={`Xóa câu ${n}`} disabled={qs.length === 1} onClick={() => setQs((xs) => xs.filter((x) => x.key !== q.key))}>Xóa câu</Button>
            </div>
          </fieldset>
        );
      })}
      {qs.length < 100 && <Button type="button" onClick={() => setQs((xs) => [...xs, blank(nextKey.current++)])}>Thêm câu hỏi</Button>}
    </div>
  );
}
