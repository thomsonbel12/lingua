import Link from "next/link";
import type { Content, Language, User } from "@prisma/client";
import { t, type MessageKey } from "@/i18n/vi";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

type Props = { content: Content & { language: Language; author?: User }; showStatus?: boolean };

export function ContentCard({ content: c, showStatus }: Props) {
  const excerpt = c.body.replace(/[#*_>`~\[\]()-]/g, "").trim().slice(0, 120);
  return (
    <Card interactive>
      <div className="card__meta">
        <Badge tone="jade">{t(`type${c.type}` as MessageKey)}</Badge>
        <Badge>{c.language.name}</Badge>
        {showStatus && <Badge>{t(`vis${c.visibility}` as MessageKey)}</Badge>}
        {showStatus && c.status !== "PUBLISHED" && <Badge tone="marker">{t(`status${c.status}` as MessageKey)}</Badge>}
      </div>
      <h3><Link href={`/c/${c.id}`}>{c.title}</Link></h3>
      {excerpt && <p className="card__excerpt">{excerpt}</p>}
      {c.author && <div className="card__meta">{c.author.displayName}</div>}
    </Card>
  );
}
