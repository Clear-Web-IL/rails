"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MessageKey } from "@/content/messages";
import type { UiNavItem } from "@/utils/contributions";
import { useLocale } from "@/ui/locale";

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
