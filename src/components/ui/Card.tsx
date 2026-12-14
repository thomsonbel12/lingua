import type { ReactNode } from "react";

export function Card({ children, interactive }: { children: ReactNode; interactive?: boolean }) {
  return <article className={interactive ? "card card--link" : "card"}>{children}</article>;
}
