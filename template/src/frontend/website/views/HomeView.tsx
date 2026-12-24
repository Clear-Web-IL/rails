"use client";

import { site } from "@/frontend/website/content/site";
import { HomeHero } from "../sections/HomeHero";
import { AboutStory } from "../sections/AboutStory";

export function HomeView() {
  return (
    <>
      {site.sections.map((section) => {
        if (section === "hero") return <HomeHero key={section} />;
        if (section === "about") return <AboutStory key={section} />;
        return null;
      })}
    </>
  );
}
