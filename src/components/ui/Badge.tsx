import type { ReactNode } from "react";

export function Badge({ tone = "plain", children }: { tone?: "plain" | "marker" | "jade" | "danger"; children: ReactNode }) {
  return <span className={tone === "plain" ? "badge" : `badge badge--${tone}`}>{children}</span>;
}
