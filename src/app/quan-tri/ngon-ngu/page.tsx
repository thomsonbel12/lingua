import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { approveLanguageAction } from "../actions";

export const metadata: Metadata = { title: "Ngôn ngữ đề xuất" };
export const dynamic = "force-dynamic";

export default async function LanguagesAdminPage() {
  const proposed = await prisma.language.findMany({ where: { status: "PROPOSED" }, include: { proposedBy: true }, orderBy: { name: "asc" } });
  return (
    <div className="stack">
      <h1>Ngôn ngữ đề xuất</h1>
      {proposed.length === 0 ? (
        <EmptyState title="Không có đề xuất nào" hint="Khi người dùng đề xuất ngôn ngữ mới, nó sẽ hiện ở đây để bạn duyệt." />
      ) : (
        proposed.map((l) => (
          <Card key={l.id}>
            <h3>{l.name} <small>({l.code})</small></h3>
            <p>Đề xuất bởi {l.proposedBy?.displayName ?? "người dùng đã xóa"}</p>
            <form action={approveLanguageAction.bind(null, l.id)}><Button type="submit" variant="primary" small>Duyệt</Button></form>
          </Card>
        ))
      )}
    </div>
  );
}
