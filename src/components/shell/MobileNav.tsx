import Link from "next/link";
import { getCurrentUser } from "@/server/auth/session";
import { t } from "@/i18n/vi";

export async function MobileNav() {
  const user = await getCurrentUser();
  return (
    <nav className="mobile-nav" aria-label="Điều hướng nhanh">
      <Link href="/kham-pha">{t("navExplore")}</Link>
      <Link href="/lop">{t("navClasses")}</Link>
      <Link href="/xep-hang">{t("navRanking")}</Link>
      <Link href="/viet">{t("navWrite")}</Link>
      <Link href={user ? "/kho-cua-toi" : "/dang-nhap"}>{user ? t("navLibrary") : t("navLogin")}</Link>
    </nav>
  );
}
