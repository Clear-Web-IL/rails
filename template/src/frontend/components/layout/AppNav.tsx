"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MessageKey } from "@/frontend/i18n/config";
import type { UiNavItem } from "@/frontend/lib/ui";
import { useLocale } from "@/frontend/providers/LocaleProvider";

export function AppNav({ links }: { links: UiNavItem[] }) {
  const pathname = usePathname();
  const { t } = useLocale();
  return (
    <nav aria-label={t("account")}>
      {links.map((item) => (
        <Link
          key={item.href + item.label}
          href={item.href}
          aria-current={pathname === item.href ? "page" : undefined}
        >
          {t(item.label as MessageKey)}
        </Link>
      ))}
    </nav>
  );
}
