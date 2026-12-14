import { t } from "@/i18n/vi";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner"><p>{t("footerTagline")}</p></div>
    </footer>
  );
}
