import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { listReviewQueue } from "@/server/moderation/reports";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { decideAction } from "../actions";

export const metadata: Metadata = { title: "Hàng chờ duyệt" };
export const dynamic = "force-dynamic";

export default async function QueuePage() {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") notFound();
  const queue = await listReviewQueue(admin);
  return (
    <div className="stack">
      <h1>Hàng chờ duyệt</h1>
      {queue.length === 0 ? (
        <EmptyState title="Hàng chờ trống" hint="Bài bị bộ lọc giữ lại hoặc bị báo cáo nhiều lần sẽ hiện ở đây." />
      ) : (
        <div className="stack">
          {queue.map((c) => (
            <Card key={c.id}>
              <div className="card__meta">
                <Badge tone="marker">{c.reports.length > 0 ? `${c.reports.length} báo cáo` : "Bộ lọc giữ lại"}</Badge>
                <span>Tác giả: {c.author.displayName} ({c.author.email})</span>
              </div>
              <h3><Link href={`/c/${c.id}`}>{c.title}</Link></h3>
              {c.body && <p className="card__excerpt">{c.body.slice(0, 240)}</p>}
              {c.reports.length > 0 && (
                <ul>{c.reports.map((r) => <li key={r.id}>{r.reason}</li>)}</ul>
              )}
              <div className="content-page__actions">
                <form action={decideAction.bind(null, c.id, "APPROVE")}><Button type="submit" variant="primary" small>Duyệt</Button></form>
                <form action={decideAction.bind(null, c.id, "REMOVE")}><Button type="submit" variant="danger" small>Gỡ bài</Button></form>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
