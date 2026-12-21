import type { ReactNode } from "react";
import { SessionProvider } from "./ui/session";
import { Shell } from "./ui/shell";
import "./globals.css";

export const metadata = {
  title: "Barbershop booking",
  description: "Authenticated booking for one barbershop.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <Shell>{children}</Shell>
        </SessionProvider>
      </body>
    </html>
  );
}
