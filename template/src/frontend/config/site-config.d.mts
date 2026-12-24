export type SiteConfigInput = {
  name: string;
  brand: {
    accent: string;
    accentInk: string;
    ink: string;
    paper: string;
    font: string;
    logo: string;
  };
  locale: {
    language: "en" | "he";
    timeZone: string;
  };
  formats: {
    en: string;
    he: string;
  };
  contact: {
    phone: string;
    email: string;
    address: {
      en: string;
      he: string;
    };
  };
  copy: {
    en: {
      tagline: string;
      about: string;
      hours: string;
    };
    he: {
      tagline: string;
      about: string;
      hours: string;
    };
  };
  legal: {
    en: {
      privacy: string;
      accessibility: string;
      terms: string;
    };
    he: {
      privacy: string;
      accessibility: string;
      terms: string;
    };
  };
  sections: Array<"hero" | "about">;
};

export const defaultSite: SiteConfigInput;
export function validateSite(input?: unknown): SiteConfigInput;
