import type { ReactNode } from "react";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { uiNav } from "@/frontend/composition/public";
import { SiteFooter } from "@/frontend/website/components/SiteFooter";

export const metadata = {
  robots: { index: false, follow: false },
};

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell area="customer" links={uiNav} footer={<SiteFooter />}>
      {children}
    </AppShell>
  );
}
