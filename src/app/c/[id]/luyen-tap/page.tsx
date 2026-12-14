import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth/session";
import { buildPracticeRound, PracticeError } from "@/server/vocab/practice";
import { NotFoundError } from "@/server/errors";
import { PracticeQuiz } from "@/components/vocab/PracticeQuiz";

export const metadata: Metadata = { title: "Luyện tập từ vựng" };
export const dynamic = "force-dynamic";

export default async function PracticePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  let questions;
  try {
    questions = await buildPracticeRound(user, id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    if (e instanceof PracticeError) {
      const owner = (await prisma.content.findUnique({ where: { id }, select: { authorId: true } }))?.authorId === user.id;
      return (
        <div className="empty">
          <h2>{e.message}</h2>
          <p>Bộ từ vựng này chưa đủ từ khác nhau để tạo câu hỏi trắc nghiệm.</p>
          {owner ? <Link className="btn btn--primary" href={`/c/${id}/sua`}>Sửa bộ từ vựng</Link> : <Link className="btn" href={`/c/${id}`}>Về bộ từ vựng</Link>}
        </div>
      );
    }
    throw e;
  }
  return (
    <div className="stack">
      <h1>Luyện tập</h1>
      <p><Link href={`/c/${id}`}>Quay lại bộ từ vựng</Link></p>
      <PracticeQuiz key={Date.now()} setId={id} questions={questions} />
    </div>
  );
}
