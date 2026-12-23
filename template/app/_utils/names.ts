export function displayName(
  name: string | null | undefined,
  fallback: string,
) {
  const trimmed = name?.trim();
  return trimmed ? trimmed : fallback;
}

export function catalogLabel(
  item:
    | {
        name: string;
        names?: { en?: string; he?: string };
      }
    | undefined,
  language: string,
  fallback: string,
) {
  if (!item) return fallback;
  if (language === "he") {
    const hebrew = item.names?.he?.trim();
    if (hebrew) return hebrew;
  }
  return displayName(item.names?.en ?? item.name, fallback);
}

export const serviceLabel = catalogLabel;
export const workerLabel = catalogLabel;
