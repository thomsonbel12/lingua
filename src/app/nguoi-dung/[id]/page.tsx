import { notFound } from "next/navigation";
import { prisma } from "@/server/db";
import { listPublic } from "@/server/content/service";
import { ContentCard } from "@/components/content/ContentCard";
import { EmptyState } from "@/components/ui/EmptyState";

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.status === "BANNED") notFound();
  const { items } = await listPublic({ authorId: id, take: 50 });
  return (
    <div className="stack">
      <h1>{user.displayName}</h1>
      {items.length === 0 ? (
        <EmptyState title="Chưa có nội dung công khai" hint="Khi người này đăng bài công khai, bài sẽ hiện ở đây." />
      ) : (
        <div className="card-grid">{items.map((c) => <ContentCard key={c.id} content={c} />)}</div>
      )}
    </div>
  );
}
