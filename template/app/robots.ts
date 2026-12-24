import type { MetadataRoute } from "next";
import { uiRoutes } from "@/frontend/composition/public";

export default function robots(): MetadataRoute.Robots {
  const privatePaths = uiRoutes
    .filter((route) => route.area !== "public")
    .map((route) => route.path.replace(/\[id\]/g, ""));
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [...new Set(["/sign-in", "/register", "/recover", "/reset", ...privatePaths])],
    },
    sitemap: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000") + "/sitemap.xml",
  };
}
