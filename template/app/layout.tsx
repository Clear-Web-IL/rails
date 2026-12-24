import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { defaultLanguage } from "@/frontend/config/defaults";
import { site, type SiteLanguage } from "@/frontend/config/site";
import { LocaleProvider } from "@/frontend/providers/LocaleProvider";
import { SessionProvider } from "@/frontend/providers/SessionProvider";
import "./globals.css";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: site.name,
    template: "%s · " + site.name,
  },
  description: site.copy.en.tagline,
};

function resolveLanguage(cookie: string | undefined): SiteLanguage {
  if (cookie === "he" || cookie === "en") return cookie;
  return defaultLanguage === "he" ? "he" : "en";
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const jar = await cookies();
  const language = resolveLanguage(jar.get("rails-lang")?.value);
  return (
    <html
      lang={language}
      dir={language === "he" ? "rtl" : "ltr"}
      style={{
        ["--accent" as string]: site.brand.accent,
        ["--accent-ink" as string]: site.brand.accentInk,
        ["--ink" as string]: site.brand.ink,
        ["--paper" as string]: site.brand.paper,
        ["--font" as string]: site.brand.font,
      }}
    >
      <body>
        <LocaleProvider language={language}>
          <SessionProvider>{children}</SessionProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
