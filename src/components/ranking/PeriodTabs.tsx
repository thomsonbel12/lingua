import Link from "next/link";
import type { Period } from "@/server/ranking/period";

const TABS: { period: Period; label: string }[] = [
  { period: "WEEK", label: "Tuần này" },
  { period: "ALL", label: "Mọi thời gian" },
];

export function PeriodTabs({ current, make }: { current: Period; make: (p: Period) => string }) {
  return (
    <nav className="period-tabs" aria-label="Khoảng thời gian">
      {TABS.map((t) => (
        <Link key={t.period} href={make(t.period)} className="period-tab" aria-current={current === t.period ? "true" : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}
