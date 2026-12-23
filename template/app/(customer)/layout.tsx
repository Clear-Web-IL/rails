import type { ReactNode } from "react";
import { AppShell } from "@/ui/app-shell";

export const metadata = {
  robots: { index: false, follow: false },
};

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <AppShell area="customer">{children}</AppShell>;
}
