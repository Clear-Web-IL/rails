import { defaultSite, validateSite } from "./site-config.mjs";

export const site = validateSite(defaultSite);

export type SiteLanguage = keyof typeof site.copy;
export type SiteConfig = typeof site;
