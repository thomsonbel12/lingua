"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import type { AuthFormState } from "./actions";

type Props = {
  mode: "register" | "login";
  action: (prev: AuthFormState, fd: FormData) => Promise<AuthFormState>;
  next?: string;
};

export function AuthForm({ mode, action, next }: Props) {
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(action, {});
  const isRegister = mode === "register";
  const err = (field: string) => (state.error && (state.field === field || (!state.field && field === "password" && !isRegister)) ? state.error : undefined);
  const generalError = state.error && !["email", "password", "displayName"].includes(state.field ?? "") && isRegister ? state.error : undefined;
  return (
    <form action={formAction} className="stack auth-form" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {isRegister && (
        <Input id="displayName" name="displayName" label="Tên hiển thị" autoComplete="name" required defaultValue={state.values?.displayName} error={err("displayName")} />
      )}
      <Input id="email" name="email" type="email" label="Email" autoComplete="email" required defaultValue={state.values?.email} error={isRegister ? err("email") : undefined} />
      <Input id="password" name="password" type="password" label="Mật khẩu" autoComplete={isRegister ? "new-password" : "current-password"} required
        hint={isRegister ? "Ít nhất 8 ký tự" : undefined} error={err("password")} />
      {generalError && <p className="field__error" role="alert">{generalError}</p>}
      <Button type="submit" variant="primary" disabled={pending}>{isRegister ? "Tạo tài khoản" : "Đăng nhập"}</Button>
      <p>
        {isRegister ? <>Đã có tài khoản? <Link href={`/dang-nhap${q}`}>Đăng nhập</Link></> : <>Chưa có tài khoản? <Link href={`/dang-ky${q}`}>Đăng ký</Link></>}
      </p>
    </form>
  );
}
