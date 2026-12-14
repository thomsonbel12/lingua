import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { nextReviewCards } from "@/server/vocab/review";
import { NotFoundError } from "@/server/errors";
import { Flashcards } from "@/components/vocab/Flashcards";

export const metadata: Metadata = { title: "Học bằng thẻ" };
export const dynamic = "force-dynamic";

export default async function StudyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  const data = await nextReviewCards(user, id).catch((e) => { if (e instanceof NotFoundError) notFound(); throw e; });
  return (
    <div className="stack">
      <h1>Học bằng thẻ</h1>
      <p><Link href={`/c/${id}`}>Quay lại bộ từ vựng</Link></p>
      <Flashcards key={Date.now()} setId={id} cards={data.cards} moreAvailable={data.dueCount + data.newCount > data.cards.length} />
    </div>
  );
}
