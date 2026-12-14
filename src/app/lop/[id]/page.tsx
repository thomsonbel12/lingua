import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getClassForViewer } from "@/server/classes/service";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = await getClassForViewer(await getCurrentUser(), id);
  return { title: c?.name ?? "Lớp học" };
}

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cls = await getClassForViewer(await getCurrentUser(), id);
  if (!cls) notFound();
  return (
    <div className="stack">
      <div className="card__meta">
        <Badge tone={cls.visibility === "PUBLIC" ? "jade" : "marker"}>{cls.visibility === "PUBLIC" ? "Công khai" : "Riêng tư"}</Badge>
        <Badge>{cls.language.name}</Badge>
      </div>
      <h1>{cls.name}</h1>
      <p>Chủ lớp: {cls.owner.displayName} · {cls.memberCount} thành viên</p>
      {cls.description && <p>{cls.description}</p>}
    </div>
  );
}
