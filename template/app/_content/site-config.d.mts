export type SiteConfigInput = {
  name: string;
  brand: {
    accent: string;
    accentInk: string;
    ink: string;
    paper: string;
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
};

export const defaultSite: SiteConfigInput;
export function validateSite(input?: unknown): SiteConfigInput;
