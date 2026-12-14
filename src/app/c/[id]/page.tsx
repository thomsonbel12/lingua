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
import { startExamAction } from "@/app/thi/actions";
import { listMyAttempts } from "@/server/exams/attempts";
import { assignedClassesFor } from "@/server/classes/assignments";

export default async function ContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const c = await getContent(id, user);
  if (!c) notFound();
  const isAuthor = user?.id === c.authorId;
  const canDelete = isAuthor || user?.role === "ADMIN";
  const attempts = c.type === "EXAM" && user ? await listMyAttempts(user, c.id) : [];
  const assignedIn = user && !c.classId ? await assignedClassesFor(user, c.id) : [];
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
        {c.classroom && <p><Link href={`/lop/${c.classroom.id}`}>Về lớp {c.classroom.name}</Link></p>}
        {assignedIn.map((k) => <p key={k.id}>Được giao trong lớp <Link href={`/lop/${k.id}`}>{k.name}</Link></p>)}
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

      {c.type === "EXAM" && (
        <section className="exam-box" aria-labelledby="exam-info">
          <h2 id="exam-info">Làm bài thi</h2>
          <p className="exam-box__facts">
            <strong>{c.questions.length} câu hỏi</strong>
            <span>{c.timeLimitSeconds ? `${c.timeLimitSeconds / 60} phút` : "Không giới hạn thời gian"}</span>
            <span>{c.showAnswers ? "Xem đáp án sau khi nộp" : "Không xem đáp án sau khi nộp"}</span>
          </p>
          {user ? (
            <form action={startExamAction.bind(null, c.id)}><Button type="submit" variant="primary">Bắt đầu làm bài</Button></form>
          ) : (
            <Link className="btn btn--primary" href={`/dang-nhap?next=${encodeURIComponent(`/c/${c.id}`)}`}>Đăng nhập để làm bài</Link>
          )}
          {attempts.length > 0 && (
            <>
              <h3>Các lần làm của bạn</h3>
              <ul className="attempt-list">
                {attempts.map((a) => (
                  <li key={a.attemptId}>
                    <Link href={`/thi/${a.attemptId}/ket-qua`}><strong>{a.score}/{a.maxScore}</strong> điểm, {a.submittedAt.toLocaleString("vi-VN")}</Link>
                    {a.late && <Badge tone="marker">Nộp trễ</Badge>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {c.type === "VOCAB_SET" && user && (
        <div className="content-page__actions study-actions">
          <Link className="btn btn--primary" href={`/c/${c.id}/on-tap`}>Học bằng thẻ</Link>
          <Link className="btn" href={`/c/${c.id}/luyen-tap`}>Luyện tập</Link>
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
