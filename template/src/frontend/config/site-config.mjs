const HEX = /^#[0-9a-fA-F]{6}$/;

export const defaultSite = {
  name: "Barbershop",
  brand: {
    accent: "#8a3b2a",
    accentInk: "#fffdf8",
    ink: "#1c1915",
    paper: "#f6f1e8",
    font: "Georgia, 'Times New Roman', serif",
    logo: "/brand/barbershop.svg",
  },
  locale: {
    language: "en",
    timeZone: "Asia/Jerusalem",
  },
  formats: {
    en: "en-GB",
    he: "he-IL",
  },
  contact: {
    phone: "03-555-0100",
    email: "hello@barbershop.example",
    address: {
      en: "12 Herzl Street, Tel Aviv",
      he: "רחוב הרצל 12, תל אביב",
    },
  },
  copy: {
    en: {
      tagline: "Cuts, styling and appointments for one neighbourhood shop.",
      about:
        "This generated website is a synthetic barbershop. Edit this file to change the public story, contact details and branding.",
      hours: "Tuesday to Saturday. Closed Sunday and Monday.",
    },
    he: {
      tagline: "תספורות, עיצוב ותורים למספרה שכונתית אחת.",
      about:
        "האתר שנוצר הוא מספרה סינתטית. ערכו קובץ זה כדי לשנות את הסיפור הציבורי, פרטי הקשר והמיתוג.",
      hours: "שלישי עד שבת. סגור בראשון ובשני.",
    },
  },
  legal: {
    en: {
      privacy:
        "This is placeholder content for the privacy policy. Replace this text before publishing the site.",
      accessibility:
        "This is placeholder content for the accessibility statement. Replace this text before publishing the site.",
      terms:
        "This is placeholder content for the terms of use. Replace this text before publishing the site.",
    },
    he: {
      privacy:
        "זהו תוכן זמני למדיניות הפרטיות. החליפו טקסט זה לפני פרסום האתר.",
      accessibility:
        "זהו תוכן זמני להצהרת הנגישות. החליפו טקסט זה לפני פרסום האתר.",
      terms:
        "זהו תוכן זמני לתנאי השימוש. החליפו טקסט זה לפני פרסום האתר.",
    },
  },
  sections: ["hero"],
};

function text(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(label + " is required.");
  }
  return value.trim();
}

function color(value, label) {
  const next = text(value, label);
  if (!HEX.test(next)) throw new Error(label + " must be a #RRGGBB color.");
  return next.toLowerCase();
}

const FONT = /^[A-Za-z0-9 ,'"-]+$/;
const LOGO = /^\/[A-Za-z0-9._/-]+\.(svg|png|jpg|jpeg|webp)$/;
const SECTIONS = new Set(["hero", "about"]);

function font(value, label) {
  const next = text(value, label);
  if (!FONT.test(next)) throw new Error(label + " must be a local font stack.");
  return next;
}

function logo(value) {
  if (value === undefined || value === null || value === "") return "";
  const next = text(value, "Logo");
  if (!LOGO.test(next)) throw new Error("Logo must be a local image path.");
  return next;
}

function localeTag(value, label) {
  const next = text(value, label);
  try {
    Intl.DateTimeFormat(next);
  } catch {
    throw new Error(label + " must be a valid locale tag.");
  }
  return next;
}

export function validateSite(input = defaultSite) {
  if (!input || typeof input !== "object") {
    throw new Error("Site configuration must be an object.");
  }
  const language = input.locale?.language ?? defaultSite.locale.language;
  if (language !== "en" && language !== "he") {
    throw new Error("Unsupported language: " + language);
  }
  const timeZone = text(
    input.locale?.timeZone ?? defaultSite.locale.timeZone,
    "Time zone",
  );
  if (!timeZone.includes("/")) {
    throw new Error("Unsupported time zone: " + timeZone);
  }
  return {
    name: text(input.name ?? defaultSite.name, "Business name"),
    brand: {
      accent: color(input.brand?.accent ?? defaultSite.brand.accent, "Accent"),
      accentInk: color(
        input.brand?.accentInk ?? defaultSite.brand.accentInk,
        "Accent ink",
      ),
      ink: color(input.brand?.ink ?? defaultSite.brand.ink, "Ink"),
      paper: color(input.brand?.paper ?? defaultSite.brand.paper, "Paper"),
      font: font(input.brand?.font ?? defaultSite.brand.font, "Font"),
      logo: logo(input.brand?.logo ?? defaultSite.brand.logo),
    },
    locale: { language, timeZone },
    formats: {
      en: localeTag(input.formats?.en ?? defaultSite.formats.en, "English format"),
      he: localeTag(input.formats?.he ?? defaultSite.formats.he, "Hebrew format"),
    },
    contact: {
      phone: text(input.contact?.phone ?? defaultSite.contact.phone, "Phone"),
      email: text(input.contact?.email ?? defaultSite.contact.email, "Email"),
      address: {
        en: text(
          input.contact?.address?.en ?? defaultSite.contact.address.en,
          "English address",
        ),
        he: text(
          input.contact?.address?.he ?? defaultSite.contact.address.he,
          "Hebrew address",
        ),
      },
    },
    copy: {
      en: {
        tagline: text(
          input.copy?.en?.tagline ?? defaultSite.copy.en.tagline,
          "English tagline",
        ),
        about: text(input.copy?.en?.about ?? defaultSite.copy.en.about, "English about"),
        hours: text(input.copy?.en?.hours ?? defaultSite.copy.en.hours, "English hours"),
      },
      he: {
        tagline: text(
          input.copy?.he?.tagline ?? defaultSite.copy.he.tagline,
          "Hebrew tagline",
        ),
        about: text(input.copy?.he?.about ?? defaultSite.copy.he.about, "Hebrew about"),
        hours: text(input.copy?.he?.hours ?? defaultSite.copy.he.hours, "Hebrew hours"),
      },
    },
    legal: {
      en: {
        privacy: text(
          input.legal?.en?.privacy ?? defaultSite.legal.en.privacy,
          "English privacy policy",
        ),
        accessibility: text(
          input.legal?.en?.accessibility ?? defaultSite.legal.en.accessibility,
          "English accessibility statement",
        ),
        terms: text(
          input.legal?.en?.terms ?? defaultSite.legal.en.terms,
          "English terms of use",
        ),
      },
      he: {
        privacy: text(
          input.legal?.he?.privacy ?? defaultSite.legal.he.privacy,
          "Hebrew privacy policy",
        ),
        accessibility: text(
          input.legal?.he?.accessibility ?? defaultSite.legal.he.accessibility,
          "Hebrew accessibility statement",
        ),
        terms: text(
          input.legal?.he?.terms ?? defaultSite.legal.he.terms,
          "Hebrew terms of use",
        ),
      },
    },
    sections: sections(input.sections ?? defaultSite.sections),
  };
}

function sections(value) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("Site sections must be a non-empty list.");
  }
  return value.map((item) => {
    if (typeof item !== "string" || !SECTIONS.has(item)) {
      throw new Error("Unsupported site section: " + item);
    }
    return item;
  });
}
