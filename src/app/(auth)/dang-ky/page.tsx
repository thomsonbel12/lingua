import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { safeNext } from "@/server/auth/next";
import { AuthForm } from "../AuthForm";
import { registerAction } from "../actions";

export const metadata: Metadata = { title: "Đăng ký" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="auth-page">
      <h1>Tạo tài khoản</h1>
      <p>Miễn phí. Có tài khoản là bạn đăng bài, lưu từ vựng và tạo lớp được ngay.</p>
      <AuthForm mode="register" action={registerAction} next={next === "/" ? undefined : next} />
    </div>
  );
}
