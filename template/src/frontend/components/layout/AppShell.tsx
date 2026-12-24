"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import type { UiArea, UiNavItem } from "@/frontend/lib/ui";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { SkipLink } from "@/frontend/components/ui/SkipLink";
import { useSession } from "@/frontend/providers/SessionProvider";
import { AppHeader } from "@/frontend/components/layout/AppHeader";
import { AppMain } from "@/frontend/components/layout/AppMain";

export function AppShell({
  area,
  links,
  children,
  footer,
}: {
  area: UiArea;
  links: UiNavItem[];
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { ready, principal } = useSession();
  const { t } = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!principal && pathname !== "/book") router.replace("/sign-in");
  }, [pathname, principal, ready, router]);

  const visible = links.filter(
    (item) =>
      item.area === area &&
      principal &&
      item.roles.includes(principal.role) &&
      !(principal.guest && item.href === "/profile"),
  );

  return (
    <div className="page-shell">
      <SkipLink href="#content">{t("skip")}</SkipLink>
      <AppHeader links={visible} />
      <AppMain allowAnonymous={pathname === "/book"}>{children}</AppMain>
      {footer}
    </div>
  );
}
