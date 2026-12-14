import type { Metadata } from "next";
import Link from "next/link";
import type { ContentType } from "@prisma/client";
import { prisma } from "@/server/db";
import { listPublic } from "@/server/content/service";
import { listLanguages } from "@/server/languages";
import { ContentCard } from "@/components/content/ContentCard";
import { Chips, TYPE_OPTIONS, href } from "@/components/content/FilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Khám phá" };
const PAGE_SIZE = 12;
const TYPES = ["POST", "LESSON", "VOCAB_SET"];

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const code = sp["ngon-ngu"]?.toLowerCase();
  const type = sp.loai && TYPES.includes(sp.loai) ? (sp.loai as ContentType) : undefined;
  const languages = await listLanguages();
  const lang = code ? languages.find((l) => l.code === code) ?? (await prisma.language.findFirst({ where: { code, status: "APPROVED" } })) : undefined;
  const { items, nextCursor } = lang === undefined && code
    ? { items: [], nextCursor: null }
    : await listPublic({ languageId: lang?.id, type, cursor: sp["con-tro"], take: PAGE_SIZE });
  const make = (extra: Record<string, string | undefined>) => href("/kham-pha", { "ngon-ngu": code, loai: type, ...extra });

  return (
    <div className="stack">
      <h1>Khám phá</h1>
      <Chips label="Lọc theo ngôn ngữ" current={code} options={languages.map((l) => ({ value: l.code, label: l.name }))} make={(v) => href("/kham-pha", { "ngon-ngu": v, loai: type })} />
      <Chips label="Lọc theo loại" current={type} options={TYPE_OPTIONS} make={(v) => href("/kham-pha", { "ngon-ngu": code, loai: v })} />
      {items.length === 0 ? (
        <EmptyState
          title="Chưa có nội dung nào ở đây"
          hint="Bạn có thể là người đăng bài đầu tiên cho ngôn ngữ này."
          action={<ButtonLink href="/viet" variant="primary">Viết bài</ButtonLink>}
        />
      ) : (
        <div className="card-grid">{items.map((c) => <ContentCard key={c.id} content={c} />)}</div>
      )}
      {nextCursor && <p><Link className="btn" href={make({ "con-tro": nextCursor })}>Xem thêm</Link></p>}
    </div>
  );
}
