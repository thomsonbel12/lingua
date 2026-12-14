import type { Metadata } from "next";
import { getCurrentUser } from "@/server/auth/session";
import { listLanguages } from "@/server/languages";
import { getLeaderboard } from "@/server/ranking/leaderboard";
import type { Period } from "@/server/ranking/period";
import { Chips, href } from "@/components/content/FilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { LeaderboardTable } from "@/components/ranking/LeaderboardTable";
import { Podium } from "@/components/ranking/Podium";
import { PeriodTabs } from "@/components/ranking/PeriodTabs";
import { ScoringRules } from "@/components/ranking/ScoringRules";

export const metadata: Metadata = { title: "Xếp hạng" };
export const dynamic = "force-dynamic";

export default async function RankingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const period: Period = sp["ky"] === "moi-luc" ? "ALL" : "WEEK";
  const code = sp["ngon-ngu"]?.toLowerCase();
  const languages = await listLanguages();
  const lang = code ? languages.find((l) => l.code === code) : undefined;
  const unknown = !!code && !lang;
  const board = unknown ? { rows: [], me: null, total: 0 } : await getLeaderboard({ scope: lang ? { kind: "LANGUAGE", languageId: lang.id } : { kind: "GLOBAL" }, period, viewerId: user?.id });
  const make = (p: Period) => href("/xep-hang", { ky: p === "ALL" ? "moi-luc" : undefined, "ngon-ngu": code });
  const ky = period === "ALL" ? "moi-luc" : undefined;
  const profile = (id: string) => `/nguoi-dung/${id}`;

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Xếp hạng</h1>
        <PeriodTabs current={period} make={make} />
      </div>
      <p className="lead">Điểm đến từ kết quả bài thi và việc ôn từ vựng mỗi ngày. {period === "WEEK" ? "Bảng tuần được tính lại vào mỗi thứ Hai." : "Bảng này tính từ lúc bắt đầu."}</p>
      <Chips label="Lọc theo ngôn ngữ" current={code} options={languages.map((l) => ({ value: l.code, label: l.name }))} make={(v) => href("/xep-hang", { ky, "ngon-ngu": v })} />
      {board.rows.length === 0 ? (
        <EmptyState title="Chưa có ai trên bảng" hint={period === "WEEK" ? "Tuần này chưa có ai ghi điểm. Làm một đề thi hoặc ôn từ vựng để lên bảng đầu tiên." : "Làm một đề thi công khai hoặc ôn từ vựng để lên bảng đầu tiên."} />
      ) : (
        <>
          <Podium rows={board.rows} makeProfileHref={profile} />
          <LeaderboardTable rows={board.rows} me={board.me} total={board.total} makeProfileHref={profile} />
        </>
      )}
      <ScoringRules />
    </div>
  );
}
