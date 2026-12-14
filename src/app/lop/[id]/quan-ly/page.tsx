import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getClassForViewer, listMembers } from "@/server/classes/service";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { InviteBox } from "@/components/classes/InviteBox";
import { ManageForm } from "@/components/classes/ManageForm";
import { DeleteClass } from "@/components/classes/DeleteClass";
import { deleteClassAction, regenerateInviteAction, removeMemberAction, updateClassAction } from "../../actions";

export const metadata: Metadata = { title: "Quản lý lớp" };
export const dynamic = "force-dynamic";

export default async function ManageClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const cls = await getClassForViewer(user, id);
  if (!cls || !user || (cls.role !== "OWNER" && user.role !== "ADMIN")) notFound();
  const members = await listMembers(user, id);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");

  return (
    <div className="stack class-manage">
      <p><Link href={`/lop/${id}`}>Về lớp {cls.name}</Link></p>
      <h1>Quản lý lớp</h1>

      <section className="stack" aria-labelledby="m-info">
        <h2 id="m-info">Thông tin lớp</h2>
        <ManageForm initial={{ name: cls.name, description: cls.description }} action={updateClassAction.bind(null, id)} />
      </section>

      {cls.visibility === "PRIVATE" && cls.inviteCode && (
        <section className="stack" aria-labelledby="m-invite">
          <h2 id="m-invite">Mời thành viên</h2>
          <InviteBox key={cls.inviteCode} url={`${proto}://${host}/moi/${cls.inviteCode}`} />
          <form action={regenerateInviteAction.bind(null, id)} className="stack">
            <p className="field__hint">Tạo lại link khiến link cũ hết hiệu lực ngay. Nên làm sau khi xóa một thành viên, nếu không họ vẫn vào lại được bằng link cũ.</p>
            <div><Button type="submit">Tạo lại link</Button></div>
          </form>
        </section>
      )}

      <section className="stack" aria-labelledby="m-members">
        <h2 id="m-members">Thành viên ({members.length})</h2>
        <div className="vocab-wrap">
          <table className="vocab">
            <thead><tr><th scope="col">Tên</th><th scope="col">Vai trò</th><th scope="col">Tham gia</th><th scope="col">Thao tác</th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.userId}>
                  <th scope="row">{m.displayName}</th>
                  <td>{m.role === "OWNER" ? <Badge tone="jade">Chủ lớp</Badge> : "Thành viên"}</td>
                  <td>{m.joinedAt.toLocaleDateString("vi-VN")}</td>
                  <td>
                    {m.role !== "OWNER" && (
                      <form action={removeMemberAction.bind(null, id, m.userId)}>
                        <Button type="submit" small variant="danger" aria-label={`Xóa ${m.displayName} khỏi lớp`}>Xóa khỏi lớp</Button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack" aria-labelledby="m-danger">
        <h2 id="m-danger">Xóa lớp</h2>
        <DeleteClass action={deleteClassAction.bind(null, id)} />
      </section>
    </div>
  );
}
