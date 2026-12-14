import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getClassForViewer, listClassMaterials } from "@/server/classes/service";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ContentCard } from "@/components/content/ContentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { joinClassAction, leaveClassAction } from "../actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = await getClassForViewer(await getCurrentUser(), id);
  return { title: c?.name ?? "Lớp học" };
}

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const cls = await getClassForViewer(user, id);
  if (!cls) notFound();
  const materials = await listClassMaterials(id, user);
  const isOwner = cls.role === "OWNER";
  const canManage = isOwner || user?.role === "ADMIN";

  return (
    <div className="stack class-page">
      <header className="class-head">
        <div className="card__meta">
          <Badge tone={cls.visibility === "PUBLIC" ? "jade" : "marker"}>{cls.visibility === "PUBLIC" ? "Công khai" : "Riêng tư"}</Badge>
          <Badge>{cls.language.name}</Badge>
        </div>
        <h1>{cls.name}</h1>
        <p className="content-page__by">Chủ lớp: {cls.owner.displayName} · {cls.memberCount} thành viên</p>
        {cls.description && <p className="class-head__desc">{cls.description}</p>}
        <div className="content-page__actions">
          {!user && cls.visibility === "PUBLIC" && <ButtonLink href={`/dang-nhap?next=${encodeURIComponent(`/lop/${id}`)}`} variant="primary">Đăng nhập để tham gia</ButtonLink>}
          {user && cls.role === null && cls.visibility === "PUBLIC" && <form action={joinClassAction.bind(null, id)}><Button type="submit" variant="primary">Tham gia lớp</Button></form>}
          {cls.role === "MEMBER" && <form action={leaveClassAction.bind(null, id)}><Button type="submit">Rời lớp</Button></form>}
          {isOwner && <ButtonLink href={`/viet?lop=${id}`} variant="primary">Đăng tài liệu</ButtonLink>}
          {canManage && <ButtonLink href={`/lop/${id}/quan-ly`}>Quản lý lớp</ButtonLink>}
        </div>
      </header>

      <section className="stack" aria-labelledby="materials">
        <h2 id="materials">Tài liệu của lớp</h2>
        {materials.length === 0 ? (
          <EmptyState title="Lớp chưa có tài liệu nào" hint={isOwner ? "Đăng bài viết, bộ từ vựng hay bộ đề đầu tiên cho lớp." : "Chủ lớp sẽ đăng tài liệu ở đây."} />
        ) : (
          <div className="card-grid">{materials.map((m) => <ContentCard key={m.id} content={m} showStatus={canManage} />)}</div>
        )}
      </section>
    </div>
  );
}
