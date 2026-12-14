import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { listLanguages } from "@/server/languages";
import { Editor } from "@/components/content/Editor";
import { ProposeLanguage } from "@/components/content/ProposeLanguage";
import { createContentAction } from "@/app/c/actions";

export const metadata: Metadata = { title: "Viết bài" };

export default async function WritePage() {
  if (!(await getCurrentUser())) redirect("/dang-nhap");
  const languages = await listLanguages();
  return (
    <div className="stack">
      <h1>Viết bài</h1>
      <Editor languages={languages.map((l) => ({ id: l.id, name: l.name }))} action={createContentAction} submitLabel="Đăng bài" />
      <ProposeLanguage />
    </div>
  );
}
