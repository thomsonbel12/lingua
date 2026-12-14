"use client";

import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Markdown } from "./Markdown";
import { QuestionEditor } from "@/components/exams/QuestionEditor";
import type { QuestionInput } from "@/server/exams/schema";
import type { FormState } from "@/app/c/actions";

export type EditorInitial = {
  type: "POST" | "LESSON" | "VOCAB_SET" | "EXAM";
  title: string;
  body: string;
  languageId: string;
  visibility: "PUBLIC" | "UNLISTED" | "PRIVATE" | "CLASS";
  vocab: { term: string; meaning: string; pronunciation?: string | null; example?: string | null }[];
  questions?: QuestionInput[];
  timeLimitMinutes?: number | null;
  showAnswers?: boolean;
};

type Row = { key: number; term: string; meaning: string; pronunciation: string; example: string };

export function Editor({ languages, initial, action, submitLabel, lockType, classInfo }: {
  languages: { id: string; name: string }[];
  initial?: EditorInitial;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  submitLabel: string;
  lockType?: boolean;
  /** Tài liệu của lớp: ẩn ô ngôn ngữ và quyền xem (do lớp quyết định). `id` chỉ có khi đang đăng mới. */
  classInfo?: { id?: string; name: string };
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const [type, setType] = useState<EditorInitial["type"]>(initial?.type ?? "POST");
  const [body, setBody] = useState(initial?.body ?? "");
  const [preview, setPreview] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [languageId, setLanguageId] = useState(initial?.languageId ?? languages[0]?.id ?? "");
  const [visibility, setVisibility] = useState<string>(initial?.visibility ?? "PUBLIC");
  const [minutes, setMinutes] = useState(initial?.timeLimitMinutes ? String(initial.timeLimitMinutes) : "");
  const [showAnswers, setShowAnswers] = useState(initial?.showAnswers ?? true);
  const nextKey = useRef(100);
  const [rows, setRows] = useState<Row[]>(
    initial?.vocab.length
      ? initial.vocab.map((v, i) => ({ key: i, term: v.term, meaning: v.meaning, pronunciation: v.pronunciation ?? "", example: v.example ?? "" }))
      : [{ key: 0, term: "", meaning: "", pronunciation: "", example: "" }],
  );
  const isVocab = type === "VOCAB_SET";
  const isExam = type === "EXAM";
  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <form action={formAction} className="stack editor">
      <div className="editor__meta">
        {lockType ? <input type="hidden" name="type" value={type} /> : null}
        <Select id="type" name={lockType ? undefined : "type"} label="Loại" value={type} disabled={lockType} onChange={(e) => setType(e.target.value as EditorInitial["type"])}>
          <option value="POST">Bài viết</option>
          <option value="LESSON">Bài học</option>
          <option value="VOCAB_SET">Bộ từ vựng</option>
          <option value="EXAM">Bộ đề thi</option>
        </Select>
        {classInfo ? (
          <>
            {classInfo.id && <input type="hidden" name="classId" value={classInfo.id} />}
            <p className="editor__class" role="note">{classInfo.id ? `Đăng vào lớp ${classInfo.name}` : `Tài liệu của lớp ${classInfo.name}`}. Ngôn ngữ và người xem do lớp quyết định.</p>
          </>
        ) : (
          <>
            <Select id="languageId" name="languageId" label="Ngôn ngữ" value={languageId} onChange={(e) => setLanguageId(e.target.value)}>
              {languages.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </Select>
            <Select id="visibility" name="visibility" label="Ai xem được" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="PUBLIC">Công khai</option>
              <option value="UNLISTED">Ai có link</option>
              <option value="PRIVATE">Riêng tư</option>
            </Select>
          </>
        )}
      </div>
      <Input id="title" name="title" label="Tiêu đề" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} required />

      <div className="editor__body">
        <div className="editor__tabs" role="group" aria-label="Chế độ soạn">
          <Button type="button" small variant={preview ? "quiet" : "default"} onClick={() => setPreview(false)} aria-pressed={!preview}>Soạn</Button>
          <Button type="button" small variant={preview ? "default" : "quiet"} onClick={() => setPreview(true)} aria-pressed={preview}>Xem trước</Button>
        </div>
        <div hidden={preview}>
          <Textarea id="body" name="body" label={isVocab ? "Mô tả bộ từ vựng" : isExam ? "Mô tả bộ đề" : "Nội dung"} hint="Hỗ trợ Markdown: **đậm**, *nghiêng*, danh sách, liên kết." value={body} onChange={(e) => setBody(e.target.value)} />
        </div>
        {preview && <div className="editor__preview"><Markdown source={body || "_Chưa có nội dung_"} /></div>}
      </div>

      {isExam && (
        <div className="stack">
          <div className="editor__meta">
            <Input id="timeLimitMinutes" name="timeLimitMinutes" type="number" min={1} max={300} inputMode="numeric" label="Thời gian làm bài (phút)" hint="Để trống nếu không giới hạn" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            <div className="field">
              <span className="field__label">Sau khi nộp bài</span>
              <label className="check"><input type="checkbox" name="showAnswers" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} /> Cho xem đáp án sau khi nộp</label>
            </div>
          </div>
          <QuestionEditor initial={initial?.questions} />
        </div>
      )}

      {isVocab && (
        <fieldset className="vocab-editor">
          <legend>Danh sách từ</legend>
          {rows.map((r, i) => (
            <div className="vocab-editor__row" key={r.key}>
              <input className="input" name="term" aria-label={`Từ ${i + 1}`} placeholder="Từ" value={r.term} onChange={(e) => update(r.key, { term: e.target.value })} />
              <input className="input" name="meaning" aria-label={`Nghĩa ${i + 1}`} placeholder="Nghĩa" value={r.meaning} onChange={(e) => update(r.key, { meaning: e.target.value })} />
              <input className="input" name="pronunciation" aria-label={`Phiên âm ${i + 1}`} placeholder="Phiên âm" value={r.pronunciation} onChange={(e) => update(r.key, { pronunciation: e.target.value })} />
              <input className="input" name="example" aria-label={`Ví dụ ${i + 1}`} placeholder="Ví dụ" value={r.example} onChange={(e) => update(r.key, { example: e.target.value })} />
              <div className="vocab-editor__tools">
                <Button type="button" variant="quiet" small aria-label={`Chuyển từ ${i + 1} lên`} disabled={i === 0} onClick={() => setRows((rs) => { const c = [...rs]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c; })}>Lên</Button>
                <Button type="button" variant="quiet" small aria-label={`Chuyển từ ${i + 1} xuống`} disabled={i === rows.length - 1} onClick={() => setRows((rs) => { const c = [...rs]; [c[i + 1], c[i]] = [c[i], c[i + 1]]; return c; })}>Xuống</Button>
                <Button type="button" variant="quiet" small aria-label={`Xóa từ ${i + 1}`} disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>Xóa</Button>
              </div>
            </div>
          ))}
          <Button type="button" onClick={() => setRows((rs) => [...rs, { key: nextKey.current++, term: "", meaning: "", pronunciation: "", example: "" }])}>Thêm từ</Button>
        </fieldset>
      )}

      {state.error && <p className="field__error" role="alert">{state.error}</p>}
      <div><Button type="submit" variant="primary" disabled={pending}>{submitLabel}</Button></div>
    </form>
  );
}
