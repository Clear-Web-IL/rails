import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Rails",
  description: "Appointment booking application rebuilt with Clean Architecture.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
