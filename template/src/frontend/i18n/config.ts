import sharedEn from "./messages/en.json";
import sharedHe from "./messages/he.json";
import websiteEn from "../website/messages/en.json";
import websiteHe from "../website/messages/he.json";
import { featureMessages } from "@/frontend/composition/messages";

export const messages = {
  en: {
    ...sharedEn,
    ...websiteEn,
    ...featureMessages.en,
  },
  he: {
    ...sharedHe,
    ...websiteHe,
    ...featureMessages.he,
  },
} as const;

export type MessageKey = keyof typeof messages.en;

export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

export const languages = ["en", "he"] as const;
