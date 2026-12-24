"use client";

import { useLocale } from "@/frontend/providers/LocaleProvider";

export function LanguageSwitch() {
  const { t, language, setLanguage } = useLocale();
  return (
    <label className="language-switch">
      <span className="visually-hidden">{t("language")}</span>
      <select
        data-testid="language-switch"
        value={language}
        onChange={(event) =>
          setLanguage(event.target.value === "he" ? "he" : "en")
        }
      >
        <option value="en">{t("english")}</option>
        <option value="he">{t("hebrew")}</option>
      </select>
    </label>
  );
}
