"use client";

import { useLocale } from "@/ui/locale";
import type { MessageKey } from "@/content/messages";

export function LegalPage({
  title,
  body,
}: {
  title: MessageKey;
  body: MessageKey;
}) {
  const { t } = useLocale();
  return (
    <section className="stack">
      <h1>{t(title)}</h1>
      <p>{t(body)}</p>
    </section>
  );
}
