import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getContent } from "@/server/content/service";
import { listLanguages } from "@/server/languages";
import { Editor } from "@/components/content/Editor";
import { updateContentAction } from "@/app/c/actions";

export const metadata: Metadata = { title: "Sửa bài" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  const c = await getContent(id, user);
  if (!c || c.authorId !== user.id || c.status === "REMOVED") notFound();
  const languages = await listLanguages();
  return (
    <div className="stack">
      <h1>Sửa bài</h1>
      <Editor
        lockType
        classInfo={c.classroom ? { name: c.classroom.name } : undefined}
        languages={languages.map((l) => ({ id: l.id, name: l.name }))}
        action={updateContentAction.bind(null, c.id)}
        submitLabel="Lưu thay đổi"
        initial={{ type: c.type, title: c.title, body: c.body, languageId: c.languageId, visibility: c.visibility, vocab: c.vocabItems,
          questions: c.questions.map((q) => ({ kind: q.kind, prompt: q.prompt, choices: q.choices, correct: q.correct, explanation: q.explanation ?? undefined, points: q.points })),
          timeLimitMinutes: c.timeLimitSeconds ? c.timeLimitSeconds / 60 : null, showAnswers: c.showAnswers }}
      />
    </div>
  );
}
