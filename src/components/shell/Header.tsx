import Link from "next/link";
import { getCurrentUser } from "@/server/auth/session";
import { logoutAction } from "@/app/(auth)/actions";
import { t } from "@/i18n/vi";
import { Button } from "@/components/ui/Button";

export async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="header">
      <div className="header__inner">
        <Link href="/" className="wordmark">{t("appName")}</Link>
        <nav className="nav" aria-label="Chính">
          <Link href="/kham-pha">{t("navExplore")}</Link>
          <Link href="/lop">{t("navClasses")}</Link>
          <Link href="/xep-hang">{t("navRanking")}</Link>
          <Link href="/viet">{t("navWrite")}</Link>
          {user && <Link href="/kho-cua-toi">{t("navLibrary")}</Link>}
          {user?.role === "ADMIN" && <Link href="/quan-tri">{t("navAdmin")}</Link>}
        </nav>
        <div className="header__actions">
          {user ? (
            <>
              <span>{user.displayName}</span>
              <form action={logoutAction}><Button variant="quiet" small type="submit">{t("navLogout")}</Button></form>
            </>
          ) : (
            <>
              <Link href="/dang-nhap">{t("navLogin")}</Link>
              <Link href="/dang-ky" className="btn btn--primary btn--small">{t("navRegister")}</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
