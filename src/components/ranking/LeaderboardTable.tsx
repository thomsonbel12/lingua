import Link from "next/link";
import type { LeaderboardRow } from "@/server/ranking/leaderboard";

type Props = { rows: LeaderboardRow[]; me: LeaderboardRow | null; total: number; makeProfileHref: (userId: string) => string };

function Row({ row, isMe, makeProfileHref }: { row: LeaderboardRow; isMe: boolean; makeProfileHref: Props["makeProfileHref"] }) {
  return (
    <tr className={isMe ? "lb__row lb__row--me" : "lb__row"} aria-current={isMe ? "true" : undefined}>
      <td className="lb__rank">{row.rank}</td>
      <td className="lb__name">
        <Link href={makeProfileHref(row.userId)}>{row.displayName}</Link>
        {isMe && <span className="badge badge--marker lb__me">Bạn</span>}
      </td>
      <td className="lb__points">
        <strong>{row.points}</strong>
        <span className="lb__detail">đề {row.examPoints} · từ vựng {row.vocabPoints}</span>
      </td>
    </tr>
  );
}

export function LeaderboardTable({ rows, me, total, makeProfileHref }: Props) {
  const meInRows = !!me && rows.some((r) => r.userId === me.userId);
  return (
    <div className="stack">
      <div className="lb-wrap">
        <table className="lb">
          <caption className="sr-only">Bảng xếp hạng, {total} người</caption>
          <thead>
            <tr><th scope="col">Hạng</th><th scope="col">Người học</th><th scope="col">Điểm</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => <Row key={r.userId} row={r} isMe={r.userId === me?.userId} makeProfileHref={makeProfileHref} />)}
          </tbody>
        </table>
      </div>
      {me && !meInRows && (
        <section className="lb-me" aria-label="Hạng của bạn">
          <h2 className="lb-me__title">Hạng của bạn</h2>
          <div className="lb-wrap">
            <table className="lb"><tbody><Row row={me} isMe makeProfileHref={makeProfileHref} /></tbody></table>
          </div>
        </section>
      )}
      <p className="lb__count">Hiển thị {rows.length} trên {total} người.</p>
    </div>
  );
}
