import type { ReactNode } from "react";
import { PublicShell } from "@/frontend/website/components/PublicShell";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
