"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { site } from "@/frontend/website/content/site";
import { uiNav } from "@/frontend/composition/contributions";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { SkipLink } from "@/frontend/components/ui/SkipLink";
import { useSession } from "@/frontend/providers/SessionProvider";
import { SiteFooter } from "@/frontend/website/components/SiteFooter";
import type { MessageKey } from "@/frontend/i18n/config";

export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t, language, setLanguage } = useLocale();
  const { principal } = useSession();
  const [open, setOpen] = useState(false);
  const role = principal?.role ?? "anonymous";
  const links = uiNav.filter(
    (item) => item.area === "public" && item.roles.includes(role),
  );
  const accountHref =
    principal?.role === "customer"
      ? uiNav.find((item) => item.area === "customer")?.href ?? "/sign-in"
      : principal
        ? uiNav.find((item) => item.area === "staff" && item.roles.includes(principal.role))
            ?.href ?? "/sign-in"
        : "/sign-in";

  return (
    <div className="page-shell">
      <SkipLink href="#content">{t("skip")}</SkipLink>
      <header className="site-header">
        <Link className="brand" href="/">
          {site.brand.logo ? (
            <img src={site.brand.logo} alt="" width={32} height={32} />
          ) : null}
          {site.name}
        </Link>
        <button
          className="secondary menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="public-nav"
          onClick={() => setOpen((value) => !value)}
        >
          {t("menu")}
        </button>
        <nav
          id="public-nav"
          className={open ? "site-nav open" : "site-nav"}
          aria-label={t("menu")}
        >
          {links.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {t(item.label as MessageKey)}
            </Link>
          ))}
          {principal ? (
            <Link href={accountHref}>{t("account")}</Link>
          ) : null}
        </nav>
        <label className="language-switch">
          <span className="visually-hidden">{t("language")}</span>
          <select
            data-testid="language-switch"
            value={language}
            onChange={(event) =>
              setLanguage(event.target.value === "he" ? "he" : "en")
            }
          >
            <option value="en">{t("english")}</option>
            <option value="he">{t("hebrew")}</option>
          </select>
        </label>
      </header>
      <main id="content">{children}</main>
      <SiteFooter />
    </div>
  );
}
