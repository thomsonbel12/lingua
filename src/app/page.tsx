import { listPublic } from "@/server/content/service";
import { HelloWall } from "@/components/home/HelloWall";
import { ContentCard } from "@/components/content/ContentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";

export default async function HomePage() {
  const { items } = await listPublic({ take: 6 });
  return (
    <>
      <HelloWall />
      <section aria-labelledby="latest" className="stack">
        <h2 id="latest">Mới đăng</h2>
        {items.length === 0 ? (
          <EmptyState title="Chưa có bài nào" hint="Hãy là người đầu tiên chia sẻ một bài học hay bộ từ vựng." action={<ButtonLink href="/viet" variant="primary">Viết bài</ButtonLink>} />
        ) : (
          <>
            <div className="card-grid">{items.map((c) => <ContentCard key={c.id} content={c} />)}</div>
            <p><ButtonLink href="/kham-pha">Xem tất cả</ButtonLink></p>
          </>
        )}
      </section>
    </>
  );
}
