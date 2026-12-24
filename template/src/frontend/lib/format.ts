import { site } from "@/frontend/config/site";

const weekdays = {
  en: ["", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  he: ["", "ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"],
} as const;

function localeTag(language?: string) {
  return language === "he" ? site.formats.he : site.formats.en;
}

export function formatLocal(iso: string, timeZone: string, language?: string) {
  return new Intl.DateTimeFormat(localeTag(language), {
    timeZone,
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

export function formatLocalTime(iso: string, timeZone: string, language?: string) {
  return new Intl.DateTimeFormat(localeTag(language), {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

export function weekdayName(weekday: number, language?: string) {
  const names = language === "he" ? weekdays.he : weekdays.en;
  return names[weekday] ?? (language === "he" ? "יום " : "Day ") + weekday;
}

export function minutesToTime(total: number) {
  const hours = Math.floor(total / 60)
    .toString()
    .padStart(2, "0");
  const minutes = (total % 60).toString().padStart(2, "0");
  return hours + ":" + minutes;
}

export function timeToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function todayInZone(timeZone: string) {
  return dateInZone(new Date().toISOString(), timeZone);
}

export function dateInZone(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}
