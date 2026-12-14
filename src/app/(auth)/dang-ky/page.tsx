import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { AuthForm } from "../AuthForm";
import { registerAction } from "../actions";

export const metadata: Metadata = { title: "Đăng ký" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="auth-page">
      <h1>Tạo tài khoản</h1>
      <p>Miễn phí. Có tài khoản là bạn đăng bài, lưu từ vựng và tạo lớp được ngay.</p>
      <AuthForm mode="register" action={registerAction} />
    </div>
  );
}
