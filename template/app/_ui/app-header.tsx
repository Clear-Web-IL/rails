"use client";

import type { UiNavItem } from "@/utils/contributions";
import { AppNav } from "@/ui/app-nav";
import { Brand } from "@/ui/brand";
import { LanguageSwitch } from "@/ui/language-switch";
import { SessionActions } from "@/ui/session-actions";

export function AppHeader({ links }: { links: UiNavItem[] }) {
  return (
    <header className="app-header">
      <Brand />
      <AppNav links={links} />
      <LanguageSwitch />
      <SessionActions />
    </header>
  );
}
