"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "@/utils/api";
import { localizeApiError } from "@/utils/errors";
import { useLocale } from "@/ui/locale";
import { useSession } from "@/ui/session";

type Profile = {
  id: string;
  displayName: string;
  phone: string;
};

export default function ProfilePage() {
  const { principal } = useSession();
  const { t } = useLocale();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!principal || principal.role !== "customer") return;
    let cancelled = false;
    (async () => {
      try {
        const next = await api<Profile>("/api/customers/me");
        if (cancelled) return;
        setProfile(next);
        setDisplayName(next.displayName);
        setPhone(next.phone);
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? localizeApiError(caught.message, t)
              : t("profileFailed"),
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal, t]);

  if (!principal) return null;
  if (principal.role !== "customer") {
    return (
      <p className="error" data-testid="profile-denied">
        {t("profileDenied")}
      </p>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const next = await api<Profile>("/api/customers/me", {
        method: "PATCH",
        body: JSON.stringify({ displayName, phone }),
      });
      setProfile(next);
      setNotice(t("profileSaved"));
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("profileSaveFailed"),
      );
    }
  };

  return (
    <section>
      <h1>{t("profileTitle")}</h1>
      <p className="muted">{t("profileLead")}</p>
      {profile ? (
        <form onSubmit={submit}>
          <label>
            {t("name")}
            <input
              data-testid="profile-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </label>
          <label>
            {t("phone")}
            <input
              className="ltr-isolate"
              data-testid="profile-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <button data-testid="profile-save" type="submit">
            {t("saveProfile")}
          </button>
        </form>
      ) : (
        <p className="muted">{t("loading")}</p>
      )}
      {notice ? <p data-testid="profile-notice">{notice}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
