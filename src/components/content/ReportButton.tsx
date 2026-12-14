"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { reportAction, type FormState } from "@/app/c/actions";

export function ReportButton({ contentId }: { contentId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(reportAction.bind(null, contentId), {});
  return (
    <details className="report">
      <summary>Báo cáo</summary>
      {state.ok ? (
        <p role="status">{state.ok}</p>
      ) : (
        <form action={formAction} className="stack">
          <Textarea id={`reason-${contentId}`} name="reason" label="Lý do" hint="Cho chúng tôi biết nội dung này sai ở đâu." required />
          {state.error && <p className="field__error" role="alert">{state.error}</p>}
          <Button type="submit" small disabled={pending}>Gửi báo cáo</Button>
        </form>
      )}
    </details>
  );
}
