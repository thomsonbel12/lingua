import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth/session";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { setUserStatusAction, setPrivateClassAllowedAction } from "../actions";

export const metadata: Metadata = { title: "Người dùng" };
export const dynamic = "force-dynamic";

export default async function UsersAdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const me = await getCurrentUser();
  const users = await prisma.user.findMany({
    where: q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { displayName: { contains: q, mode: "insensitive" } }] } : undefined,
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return (
    <div className="stack">
      <h1>Người dùng</h1>
      <form method="get" className="stack">
        <label className="field__label" htmlFor="q">Tìm theo email hoặc tên</label>
        <div className="search-row">
          <input id="q" name="q" className="input" defaultValue={q} />
          <Button type="submit">Tìm</Button>
        </div>
      </form>
      {users.length === 0 ? (
        <EmptyState title="Không có người dùng nào khớp" hint="Thử một phần khác của email hoặc tên." />
      ) : (
        <div className="vocab-wrap">
          <table className="vocab">
            <thead><tr><th scope="col">Tên</th><th scope="col">Email</th><th scope="col">Trạng thái</th><th scope="col">Gói</th><th scope="col">Thao tác</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <th scope="row">{u.displayName}</th>
                  <td>{u.email}</td>
                  <td><Badge tone={u.status === "ACTIVE" ? "plain" : u.status === "BANNED" ? "danger" : "marker"}>{u.status === "ACTIVE" ? "Bình thường" : u.status === "BANNED" ? "Bị khóa" : "Bị hạn chế"}</Badge></td>
                  <td>{u.canCreatePrivateClass ? <Badge tone="marker">Có thể tạo lớp private</Badge> : <Badge tone="plain">Chưa có gói</Badge>}</td>
                  <td className="row-actions">
                    <form action={setPrivateClassAllowedAction.bind(null, u.id, !u.canCreatePrivateClass)}>
                      <Button type="submit" small aria-label={`${u.canCreatePrivateClass ? "Tắt" : "Bật"} gói cho ${u.displayName}`}>{u.canCreatePrivateClass ? "Tắt gói" : "Bật gói"}</Button>
                    </form>
                    {u.id !== me?.id && (
                      <>
                        {u.status !== "ACTIVE" && <form action={setUserStatusAction.bind(null, u.id, "ACTIVE")}><Button type="submit" small>Mở lại</Button></form>}
                        {u.status === "ACTIVE" && <form action={setUserStatusAction.bind(null, u.id, "RESTRICTED")}><Button type="submit" small>Hạn chế</Button></form>}
                        {u.status !== "BANNED" && <form action={setUserStatusAction.bind(null, u.id, "BANNED")}><Button type="submit" variant="danger" small>Khóa</Button></form>}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
