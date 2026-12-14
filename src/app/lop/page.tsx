import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/server/auth/session";
import { listMyClasses, listPublicClasses } from "@/server/classes/service";
import { listLanguages } from "@/server/languages";
import { ClassCard } from "@/components/classes/ClassCard";
import { Chips, href } from "@/components/content/FilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Lớp học" };
export const dynamic = "force-dynamic";
const PAGE_SIZE = 12;

export default async function ClassesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const code = sp["ngon-ngu"]?.toLowerCase();
  const languages = await listLanguages();
  const lang = code ? languages.find((l) => l.code === code) : undefined;
  const unknown = !!code && !lang;
  const [mine, pub] = await Promise.all([
    user ? listMyClasses(user) : Promise.resolve([]),
    unknown ? Promise.resolve({ items: [], nextCursor: null }) : listPublicClasses({ languageId: lang?.id, cursor: sp["con-tro"], take: PAGE_SIZE }),
  ]);

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Lớp học</h1>
        <ButtonLink href="/lop/tao" variant="primary">Tạo lớp</ButtonLink>
      </div>

      {user && (
        <section className="stack" aria-labelledby="my-classes">
          <h2 id="my-classes">Lớp của tôi</h2>
          {mine.length === 0 ? (
            <EmptyState title="Bạn chưa ở lớp nào" hint="Tham gia một lớp công khai bên dưới, hoặc tạo lớp của riêng bạn." />
          ) : (
            <div className="card-grid">{mine.map((c) => <ClassCard key={c.id} cls={c} />)}</div>
          )}
        </section>
      )}

      <section className="stack" aria-labelledby="public-classes">
        <h2 id="public-classes">Khám phá lớp công khai</h2>
        <Chips label="Lọc theo ngôn ngữ" current={code} options={languages.map((l) => ({ value: l.code, label: l.name }))} make={(v) => href("/lop", { "ngon-ngu": v })} />
        {pub.items.length === 0 ? (
          <EmptyState title="Chưa có lớp công khai nào ở đây" hint="Bạn có thể mở lớp đầu tiên cho ngôn ngữ này." />
        ) : (
          <div className="card-grid">{pub.items.map((c) => <ClassCard key={c.id} cls={c} />)}</div>
        )}
        {pub.nextCursor && <p><Link className="btn" href={href("/lop", { "ngon-ngu": code, "con-tro": pub.nextCursor })}>Xem thêm</Link></p>}
      </section>
    </div>
  );
}
