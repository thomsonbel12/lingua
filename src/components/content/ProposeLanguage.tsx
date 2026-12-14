"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { proposeLanguageAction, type FormState } from "@/app/c/actions";

export function ProposeLanguage() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(proposeLanguageAction, {});
  return (
    <details className="report">
      <summary>Không thấy ngôn ngữ của bạn?</summary>
      {state.ok ? (
        <p role="status">{state.ok}</p>
      ) : (
        <form action={formAction} className="stack">
          <Input id="lang-code" name="code" label="Mã ngôn ngữ" hint="Ví dụ: tl, sv, pl" required />
          <Input id="lang-name" name="name" label="Tên ngôn ngữ" hint="Ví dụ: Tiếng Tagalog" required />
          {state.error && <p className="field__error" role="alert">{state.error}</p>}
          <Button type="submit" small disabled={pending}>Gửi đề xuất</Button>
        </form>
      )}
    </details>
  );
}
