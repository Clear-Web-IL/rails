import type { ReactNode } from "react";
import { PublicShell } from "@/ui/public-shell";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
