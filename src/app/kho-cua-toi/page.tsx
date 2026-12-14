import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ContentType } from "@prisma/client";
import { getCurrentUser } from "@/server/auth/session";
import { listMine } from "@/server/content/service";
import { ContentCard } from "@/components/content/ContentCard";
import { Chips, TYPE_OPTIONS, href } from "@/components/content/FilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Kho của tôi" };
const TYPES = ["POST", "LESSON", "VOCAB_SET", "EXAM"];

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  const sp = await searchParams;
  const type = sp.loai && TYPES.includes(sp.loai) ? (sp.loai as ContentType) : undefined;
  const items = await listMine(user, { type });
  return (
    <div className="stack">
      <h1>Kho của tôi</h1>
      <Chips label="Lọc theo loại" current={type} options={TYPE_OPTIONS} make={(v) => href("/kho-cua-toi", { loai: v })} />
      {items.length === 0 ? (
        <EmptyState title="Kho của bạn còn trống" hint="Bài viết, bài học và bộ từ vựng bạn tạo sẽ nằm ở đây, kể cả bài riêng tư." action={<ButtonLink href="/viet" variant="primary">Viết bài đầu tiên</ButtonLink>} />
      ) : (
        <div className="card-grid">{items.map((c) => <ContentCard key={c.id} content={c} showStatus />)}</div>
      )}
    </div>
  );
}
