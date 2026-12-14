import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/server/auth/session";
import { getContent } from "@/server/content/service";
import { t, type MessageKey } from "@/i18n/vi";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Markdown } from "@/components/content/Markdown";
import { ReportButton } from "@/components/content/ReportButton";
import { deleteContentAction } from "@/app/c/actions";

export default async function ContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const c = await getContent(id, user);
  if (!c) notFound();
  const isAuthor = user?.id === c.authorId;
  const canDelete = isAuthor || user?.role === "ADMIN";
  return (
    <article className="content-page">
      <header className="content-page__head">
        <div className="card__meta">
          <Badge tone="jade">{t(`type${c.type}` as MessageKey)}</Badge>
          <Badge>{c.language.name}</Badge>
          {isAuthor && <Badge>{t(`vis${c.visibility}` as MessageKey)}</Badge>}
          {c.status !== "PUBLISHED" && <Badge tone="marker">{t(`status${c.status}` as MessageKey)}</Badge>}
        </div>
        <h1>{c.title}</h1>
        <p className="content-page__by">Bởi {c.author.displayName}, {c.createdAt.toLocaleDateString("vi-VN")}</p>
      </header>

      {c.body && <Markdown source={c.body} />}

      {c.type === "VOCAB_SET" && (
        <div className="vocab-wrap">
          <table className="vocab">
            <thead><tr><th scope="col">Từ</th><th scope="col">Nghĩa</th><th scope="col">Phiên âm</th><th scope="col">Ví dụ</th></tr></thead>
            <tbody>
              {c.vocabItems.map((v) => (
                <tr key={v.id}>
                  <th scope="row" lang={c.language.code}>{v.term}</th>
                  <td>{v.meaning}</td>
                  <td>{v.pronunciation}</td>
                  <td lang={c.language.code}>{v.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <footer className="content-page__actions">
        {isAuthor && <Link href={`/c/${c.id}/sua`} className="btn btn--small">Sửa</Link>}
        {canDelete && <form action={deleteContentAction.bind(null, c.id)}><Button type="submit" variant="danger" small>Xóa bài</Button></form>}
        {user && !isAuthor && <ReportButton contentId={c.id} />}
        {!user && <Link href="/dang-nhap">Đăng nhập để báo cáo nội dung này</Link>}
      </footer>
    </article>
  );
}
