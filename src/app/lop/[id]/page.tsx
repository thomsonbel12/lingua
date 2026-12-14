import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getClassForViewer, listClassMaterials } from "@/server/classes/service";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ContentCard } from "@/components/content/ContentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { AssignForm } from "@/components/classes/AssignForm";
import { listAssignable, listAssignments } from "@/server/classes/assignments";
import { t, type MessageKey } from "@/i18n/vi";
import Link from "next/link";
import { joinClassAction, leaveClassAction, unassignAction } from "../actions";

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
  const showAssignments = !!user && (cls.role !== null || user.role === "ADMIN");
  const assignments = showAssignments && user ? await listAssignments(user, id) : [];
  const assignable = isOwner && user ? await listAssignable(user, id) : [];
  const now = Date.now();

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
          <ButtonLink href={`/lop/${id}/xep-hang`}>Xếp hạng của lớp</ButtonLink>
          {canManage && <ButtonLink href={`/lop/${id}/quan-ly`}>Quản lý lớp</ButtonLink>}
        </div>
      </header>

      {showAssignments && (
        <section className="stack" aria-labelledby="assignments">
          <h2 id="assignments">Bài được giao</h2>
          {assignments.length === 0 ? (
            <EmptyState title="Chưa có bài nào được giao" hint={isOwner ? "Giao một bộ đề hoặc bộ từ vựng cho cả lớp bên dưới." : "Khi chủ lớp giao bài, bạn sẽ thấy ở đây."} />
          ) : (
            <ul className="assign-list">
              {assignments.map((a) => (
                <li key={a.id} className="assign-item">
                  <div>
                    <Badge tone="jade">{t(`type${a.content.type}` as MessageKey)}</Badge>{" "}
                    <Link href={`/c/${a.content.id}`}>{a.content.title}</Link>
                    {a.dueAt && (
                      <p className="field__hint">Hạn: {a.dueAt.toLocaleString("vi-VN")}{a.dueAt.getTime() < now && " · Đã quá hạn"}</p>
                    )}
                  </div>
                  {canManage && (
                    <div className="row-actions">
                      <Link className="btn btn--small" href={`/lop/${id}/ket-qua/${a.id}`}>Xem kết quả</Link>
                      <form action={unassignAction.bind(null, id, a.id)}>
                        <Button type="submit" small aria-label={`Bỏ giao ${a.content.title}`}>Bỏ giao</Button>
                      </form>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {isOwner && <AssignForm classId={id} options={assignable.map((c) => ({ id: c.id, title: c.title }))} />}
        </section>
      )}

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
