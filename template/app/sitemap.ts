import type { MetadataRoute } from "next";
import { uiRoutes } from "@/frontend/composition/public";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return uiRoutes
    .filter((route) => route.area === "public" && !route.path.includes("["))
    .map((route) => ({
      url: base + (route.path === "/" ? "" : route.path),
      changeFrequency: "weekly",
      priority: route.path === "/" ? 1 : 0.6,
    }));
}
