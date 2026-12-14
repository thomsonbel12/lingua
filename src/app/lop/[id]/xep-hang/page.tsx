import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getClassForViewer } from "@/server/classes/service";
import { getClassLeaderboard } from "@/server/ranking/leaderboard";
import type { Period } from "@/server/ranking/period";
import { href } from "@/components/content/FilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { LeaderboardTable } from "@/components/ranking/LeaderboardTable";
import { Podium } from "@/components/ranking/Podium";
import { PeriodTabs } from "@/components/ranking/PeriodTabs";
import { ScoringRules } from "@/components/ranking/ScoringRules";

export const metadata: Metadata = { title: "Xếp hạng của lớp" };
export const dynamic = "force-dynamic";

export default async function ClassRankingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getCurrentUser();
  const cls = await getClassForViewer(user, id);
  if (!cls) notFound();
  const period: Period = sp["ky"] === "moi-luc" ? "ALL" : "WEEK";
  const board = await getClassLeaderboard(user, id, period);
  if (!board) notFound();
  const profile = (uid: string) => `/nguoi-dung/${uid}`;

  return (
    <div className="stack">
      <p><Link href={`/lop/${id}`}>← {cls.name}</Link></p>
      <div className="page-head">
        <h1>Xếp hạng của lớp</h1>
        <PeriodTabs current={period} make={(p) => href(`/lop/${id}/xep-hang`, { ky: p === "ALL" ? "moi-luc" : undefined })} />
      </div>
      <p className="lead">Chỉ tính thành viên hiện tại và điểm từ tài liệu của lớp hoặc nội dung được giao cho lớp.</p>
      {board.rows.length === 0 ? (
        <EmptyState title="Chưa có ai trên bảng" hint="Khi thành viên làm đề hoặc ôn từ vựng được giao cho lớp, điểm sẽ hiện ở đây." />
      ) : (
        <>
          <Podium rows={board.rows} makeProfileHref={profile} />
          <LeaderboardTable rows={board.rows} me={board.me} total={board.total} makeProfileHref={profile} />
        </>
      )}
      <ScoringRules scope="class" />
    </div>
  );
}
