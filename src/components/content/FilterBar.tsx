import Link from "next/link";
import { t, type MessageKey } from "@/i18n/vi";

type Opt = { value: string; label: string };

function href(base: string, params: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

export function Chips({ label, options, current, make }: { label: string; options: Opt[]; current?: string; make: (value?: string) => string }) {
  return (
    <nav className="chips" aria-label={label}>
      <Link href={make(undefined)} className="chip" aria-current={!current ? "true" : undefined}>Tất cả</Link>
      {options.map((o) => (
        <Link key={o.value} href={make(o.value)} className="chip" aria-current={current === o.value ? "true" : undefined}>{o.label}</Link>
      ))}
    </nav>
  );
}

export const TYPE_OPTIONS: Opt[] = (["POST", "LESSON", "VOCAB_SET", "EXAM"] as const).map((v) => ({ value: v, label: t(`type${v}` as MessageKey) }));
export { href };
