"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { assignAction, type AssignState } from "@/app/lop/actions";

export function AssignForm({ classId, options }: { classId: string; options: { id: string; title: string }[] }) {
  const [state, formAction, pending] = useActionState<AssignState, FormData>(assignAction.bind(null, classId), {});
  const [contentId, setContentId] = useState(options[0]?.id ?? "");
  if (options.length === 0) {
    return <p className="field__hint">Bạn chưa có bộ đề hay bộ từ vựng nào để giao. Hãy đăng một bộ trước (có thể đăng thẳng vào lớp).</p>;
  }
  return (
    <form action={formAction} className="stack assign-form">
      <h3>Giao bài</h3>
      <Select id="contentId" name="contentId" label="Chọn bài để giao" value={contentId} onChange={(e) => setContentId(e.target.value)} error={state.error}>
        {options.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
      </Select>
      <Input id="dueAt" name="dueAt" type="datetime-local" label="Hạn nộp (không bắt buộc)" hint="Chỉ để nhắc: quá hạn vẫn làm được và sẽ được đánh dấu." />
      <div><Button type="submit" variant="primary" disabled={pending}>Giao bài</Button></div>
    </form>
  );
}
