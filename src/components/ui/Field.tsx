import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

type Base = { label: string; hint?: string; error?: string; id: string };

function Wrap({ id, label, hint, error, children }: Base & { children: ReactNode }) {
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="field__hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="field__error" id={`${id}-error`} role="alert">{error}</span>}
    </div>
  );
}
const describedBy = (id: string, hint?: string, error?: string) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function Input({ label, hint, error, id, ...rest }: Base & InputHTMLAttributes<HTMLInputElement>) {
  return <Wrap {...{ label, hint, error, id }}><input id={id} className="input" aria-invalid={!!error} aria-describedby={describedBy(id, hint, error)} {...rest} /></Wrap>;
}
export function Textarea({ label, hint, error, id, ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <Wrap {...{ label, hint, error, id }}><textarea id={id} className="textarea" aria-invalid={!!error} aria-describedby={describedBy(id, hint, error)} {...rest} /></Wrap>;
}
export function Select({ label, hint, error, id, children, ...rest }: Base & SelectHTMLAttributes<HTMLSelectElement>) {
  return <Wrap {...{ label, hint, error, id }}><select id={id} className="select" aria-invalid={!!error} aria-describedby={describedBy(id, hint, error)} {...rest}>{children}</select></Wrap>;
}
