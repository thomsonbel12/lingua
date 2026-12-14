import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "default" | "primary" | "danger" | "quiet";
const cls = (v: Variant, small?: boolean) =>
  ["btn", v !== "default" && `btn--${v}`, small && "btn--small"].filter(Boolean).join(" ");

export function Button({ variant = "default", small, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean }) {
  return <button {...rest} className={[cls(variant, small), className].filter(Boolean).join(" ")} />;
}

export function ButtonLink({ href, variant = "default", small, children }: { href: string; variant?: Variant; small?: boolean; children: ReactNode }) {
  return <Link href={href} className={cls(variant, small)}>{children}</Link>;
}
