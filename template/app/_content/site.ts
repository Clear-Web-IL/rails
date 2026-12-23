export const site = {
  name: "Barbershop",
  brand: {
    accent: "#8a3b2a",
    ink: "#1c1915",
    paper: "#f6f1e8",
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
} as const;

export type SiteLanguage = keyof typeof site.copy;
