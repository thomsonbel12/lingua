"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import type { ClassFormState } from "@/app/lop/actions";

export function ClassForm({ languages, canPrivate, action }: {
  languages: { id: string; name: string }[];
  canPrivate: boolean;
  action: (prev: ClassFormState, fd: FormData) => Promise<ClassFormState>;
}) {
  const [state, formAction, pending] = useActionState<ClassFormState, FormData>(action, {});
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [languageId, setLanguageId] = useState(languages[0]?.id ?? "");
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");

  return (
    <form action={formAction} className="stack class-form">
      <Input id="name" name="name" label="Tên lớp" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} error={state.field === "name" ? state.error : undefined} />
      <Textarea id="description" name="description" label="Mô tả" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} hint="Lớp dành cho ai, học gì, học khi nào." />
      <Select id="languageId" name="languageId" label="Ngôn ngữ" value={languageId} onChange={(e) => setLanguageId(e.target.value)}>
        {languages.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </Select>

      <fieldset className="radio-group">
        <legend className="field__label">Ai vào được lớp</legend>
        <label className="radio-card">
          <input type="radio" name="visibility" value="PUBLIC" checked={visibility === "PUBLIC"} onChange={() => setVisibility("PUBLIC")} />
          <span><strong>Công khai</strong><span className="field__hint">Ai cũng xem và tham gia được. Miễn phí.</span></span>
        </label>
        <label className="radio-card" aria-disabled={!canPrivate}>
          <input type="radio" name="visibility" value="PRIVATE" disabled={!canPrivate} checked={visibility === "PRIVATE"} onChange={() => setVisibility("PRIVATE")} aria-describedby="private-hint" />
          <span><strong>Riêng tư</strong><span className="field__hint" id="private-hint">{canPrivate ? "Chỉ vào được bằng link mời do bạn gửi." : "Lớp riêng tư cần gói. Liên hệ quản trị viên để được bật."}</span></span>
        </label>
      </fieldset>

      {state.error && state.field === "general" && <p className="field__error" role="alert">{state.error}</p>}
      <div><Button type="submit" variant="primary" disabled={pending}>{pending ? "Đang tạo…" : "Tạo lớp"}</Button></div>
    </form>
  );
}
