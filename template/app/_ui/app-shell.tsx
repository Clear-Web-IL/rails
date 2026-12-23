"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { uiNav, type UiArea } from "@/utils/contributions";
import { useLocale } from "@/ui/locale";
import { SkipLink } from "@/ui/primitives";
import { useSession } from "@/ui/session";
import { AppHeader } from "@/ui/app-header";
import { AppMain } from "@/ui/app-main";
import { SiteFooter } from "@/ui/site-footer";

export function AppShell({
  area,
  children,
}: {
  area: UiArea;
  children: ReactNode;
}) {
  const { ready, principal } = useSession();
  const { t } = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!principal) router.replace("/sign-in");
  }, [pathname, principal, ready, router]);

  const links = uiNav.filter(
    (item) =>
      item.area === area &&
      principal &&
      item.roles.includes(principal.role),
  );

  return (
    <div className="page-shell">
      <SkipLink href="#content">{t("skip")}</SkipLink>
      <AppHeader links={links} />
      <AppMain>{children}</AppMain>
      <SiteFooter />
    </div>
  );
}
