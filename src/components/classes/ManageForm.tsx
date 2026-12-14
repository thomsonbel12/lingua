"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import type { ManageState } from "@/app/lop/actions";

export function ManageForm({ initial, action }: {
  initial: { name: string; description: string };
  action: (prev: ManageState, fd: FormData) => Promise<ManageState>;
}) {
  const [state, formAction, pending] = useActionState<ManageState, FormData>(action, {});
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  return (
    <form action={formAction} className="stack class-form">
      <Input id="name" name="name" label="Tên lớp" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} error={state.error} />
      <Textarea id="description" name="description" label="Mô tả" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="row-actions">
        <Button type="submit" variant="primary" disabled={pending}>Lưu thay đổi</Button>
        {state.ok && <span role="status" className="field__hint">{state.ok}</span>}
      </div>
    </form>
  );
}
