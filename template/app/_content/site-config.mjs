const HEX = /^#[0-9a-fA-F]{6}$/;

export const defaultSite = {
  name: "Barbershop",
  brand: {
    accent: "#8a3b2a",
    accentInk: "#fffdf8",
    ink: "#1c1915",
    paper: "#f6f1e8",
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
  };
}
