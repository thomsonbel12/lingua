import Link from "next/link";
import type { LeaderboardRow } from "@/server/ranking/leaderboard";

/** Ba hạng đầu dạng bục. Hạng ghi bằng chữ, không chỉ bằng màu. Chỉ hiện khi có từ 3 người. */
export function Podium({ rows, makeProfileHref }: { rows: LeaderboardRow[]; makeProfileHref: (userId: string) => string }) {
  if (rows.length < 3) return null;
  const top = rows.slice(0, 3);
  return (
    <ol className="podium" aria-label="Ba người dẫn đầu">
      {top.map((r, i) => (
        <li key={r.userId} className={`podium__step podium__step--${i + 1}`}>
          <span className="podium__rank">Hạng {r.rank}</span>
          <Link href={makeProfileHref(r.userId)} className="podium__name">{r.displayName}</Link>
          <span className="podium__points"><strong>{r.points}</strong> điểm</span>
        </li>
      ))}
    </ol>
  );
}
