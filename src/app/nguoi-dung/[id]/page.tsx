import { notFound } from "next/navigation";
import { prisma } from "@/server/db";
import { listPublic } from "@/server/content/service";
import { ContentCard } from "@/components/content/ContentCard";
import { getCurrentUser } from "@/server/auth/session";
import { getRankSummary } from "@/server/ranking/leaderboard";
import { EmptyState } from "@/components/ui/EmptyState";

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.status === "BANNED") notFound();
  const viewer = await getCurrentUser();
  const [{ items }, summary] = await Promise.all([listPublic({ authorId: id, take: 50 }), getRankSummary(id)]);
  const isSelf = viewer?.id === id;
  const hasPoints = summary.allTime.points > 0;
  const rank = (r: number | null) => (r ? `Hạng ${r}` : "Chưa có hạng");
  return (
    <div className="stack">
      <h1>{user.displayName}</h1>
      <section className="score-block" aria-labelledby="score-title">
        <h2 id="score-title">Điểm học tập</h2>
        {hasPoints ? (
          <dl className="score-block__grid">
            <div><dt>Mọi thời gian</dt><dd><strong>{summary.allTime.points}</strong> điểm · {rank(summary.allTime.rank)}</dd></div>
            <div><dt>Tuần này</dt><dd><strong>{summary.week.points}</strong> điểm · {rank(summary.week.rank)}</dd></div>
          </dl>
        ) : (
          <p className="score-block__empty">{isSelf ? "Chưa có điểm. Làm một bộ đề của người khác để bắt đầu." : "Chưa có điểm"}</p>
        )}
      </section>
      {items.length === 0 ? (
        <EmptyState title="Chưa có nội dung công khai" hint="Khi người này đăng bài công khai, bài sẽ hiện ở đây." />
      ) : (
        <div className="card-grid">{items.map((c) => <ContentCard key={c.id} content={c} />)}</div>
      )}
    </div>
  );
}
