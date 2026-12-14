"use client";

import { t } from "@/i18n/vi";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return <EmptyState title={t("errorTitle")} hint={t("errorHint")} action={<Button variant="primary" onClick={reset}>{t("retry")}</Button>} />;
}
