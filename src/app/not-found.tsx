import { t } from "@/i18n/vi";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return <EmptyState title={t("notFoundTitle")} hint={t("notFoundHint")} action={<ButtonLink href="/" variant="primary">{t("goHome")}</ButtonLink>} />;
}
