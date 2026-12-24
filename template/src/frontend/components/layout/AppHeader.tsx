"use client";

import type { UiNavItem } from "@/frontend/lib/ui";
import { AppNav } from "@/frontend/components/layout/AppNav";
import { Brand } from "@/frontend/components/layout/Brand";
import { LanguageSwitch } from "@/frontend/components/layout/LanguageSwitch";
import { SessionActions } from "@/frontend/components/layout/SessionActions";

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
