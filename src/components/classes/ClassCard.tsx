import Link from "next/link";
import type { Classroom, Language } from "@prisma/client";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

type Props = { cls: Pick<Classroom, "id" | "name" | "description" | "visibility"> & { language: Language; memberCount: number } };

export function ClassCard({ cls }: Props) {
  return (
    <Card interactive>
      <div className="card__meta">
        <Badge tone={cls.visibility === "PUBLIC" ? "jade" : "marker"}>{cls.visibility === "PUBLIC" ? "Công khai" : "Riêng tư"}</Badge>
        <Badge>{cls.language.name}</Badge>
      </div>
      <h3><Link href={`/lop/${cls.id}`}>{cls.name}</Link></h3>
      {cls.description && <p className="card__excerpt">{cls.description.slice(0, 120)}</p>}
      <div className="card__meta">{cls.memberCount} thành viên</div>
    </Card>
  );
}
