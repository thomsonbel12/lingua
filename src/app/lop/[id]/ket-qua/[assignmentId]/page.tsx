import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getAssignmentResults } from "@/server/classes/assignments";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Kết quả bài giao" };
export const dynamic = "force-dynamic";

export default async function ResultsPage({ params }: { params: Promise<{ id: string; assignmentId: string }> }) {
  const { id, assignmentId } = await params;
  const user = await getCurrentUser();
  if (!user) notFound();
  const data = await getAssignmentResults(user, id, assignmentId).catch((e) => {
    if (e instanceof ForbiddenError || e instanceof NotFoundError) notFound();
    throw e;
  });
  const { assignment, rows } = data;
  const isExam = assignment.content.type === "EXAM";
  return (
    <div className="stack">
      <p><Link href={`/lop/${id}`}>Về lớp</Link></p>
      <h1>{assignment.content.title}</h1>
      <p className="content-page__by">Kết quả của từng thành viên{assignment.dueAt ? ` · Hạn: ${assignment.dueAt.toLocaleString("vi-VN")}` : ""}</p>
      {rows.length === 0 ? (
        <EmptyState title="Chưa có thành viên nào" hint="Khi có người vào lớp, kết quả của họ sẽ hiện ở đây." />
      ) : (
        <div className="vocab-wrap">
          <table className="vocab">
            <thead>
              <tr>
                <th scope="col">Thành viên</th>
                {isExam ? <><th scope="col">Số lượt làm</th><th scope="col">Điểm tốt nhất</th></> : <th scope="col">Tiến độ</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.userId}>
                  <th scope="row">{r.displayName}</th>
                  {r.kind === "EXAM" ? (
                    <>
                      <td>{r.attempts}</td>
                      <td>
                        {r.bestScore === null ? "Chưa làm" : <strong>{r.bestScore}/{r.maxScore}</strong>}
                        {r.afterDue && <> <Badge tone="marker">Sau hạn</Badge></>}
                      </td>
                    </>
                  ) : (
                    <td>đã học {r.studied}/{r.total} từ</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
