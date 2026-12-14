import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getClassForViewer } from "@/server/classes/service";
import { listLanguages } from "@/server/languages";
import { Editor } from "@/components/content/Editor";
import { ProposeLanguage } from "@/components/content/ProposeLanguage";
import { createContentAction } from "@/app/c/actions";

export const metadata: Metadata = { title: "Viết bài" };

export default async function WritePage({ searchParams }: { searchParams: Promise<{ lop?: string }> }) {
  const { lop } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/dang-nhap?next=${encodeURIComponent(lop ? `/viet?lop=${lop}` : "/viet")}`);
  const cls = lop ? await getClassForViewer(user, lop) : null;
  if (lop && cls?.role !== "OWNER") notFound();
  const languages = await listLanguages();
  return (
    <div className="stack">
      <h1>Viết bài</h1>
      <Editor
        languages={languages.map((l) => ({ id: l.id, name: l.name }))}
        action={createContentAction}
        submitLabel="Đăng bài"
        classInfo={cls ? { id: cls.id, name: cls.name } : undefined}
      />
      {!cls && <ProposeLanguage />}
    </div>
  );
}
