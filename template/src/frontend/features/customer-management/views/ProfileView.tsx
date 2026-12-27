"use client";

import { FormEvent, useEffect, useState } from "react";
import { ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { fetchMyProfile, updateMyProfile } from "../api/customers.api";
import type { Profile } from "../types/profile";
import {
  addIdentifier,
  GuestVerifyForm,
} from "@/frontend/features/authentication/public";

export function ProfileView() {
  const { principal } = useSession();
  const { t } = useLocale();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!principal || principal.role !== "customer" || principal.guest) return;
    let cancelled = false;
    (async () => {
      try {
        const next = await fetchMyProfile();
        if (cancelled) return;
        setProfile(next);
        setDisplayName(next.displayName);
        setPhone(next.phone);
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? localizeApiError(caught, t)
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
  if (principal.role !== "customer" || principal.guest) {
    return (
      <p className="error" data-testid="profile-denied">
        {t("profileDenied")}
      </p>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const next = await updateMyProfile({ displayName, phone });
      setProfile(next);
      setNotice(t("profileSaved"));
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("profileSaveFailed"),
      );
    } finally {
      setPending(false);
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
          <button data-testid="profile-save" disabled={pending} type="submit">
            {t("saveProfile")}
          </button>
        </form>
      ) : (
        <p className="muted">{t("loading")}</p>
      )}
      {notice ? <p data-testid="profile-notice">{notice}</p> : null}
      {error ? <p className="error">{error}</p> : null}
      <section className="card stack">
        <h2>{t("addIdentifierTitle")}</h2>
        <p className="muted">{t("addIdentifierLead")}</p>
        <GuestVerifyForm
          purpose="add-identifier"
          onVerified={async (result) => {
            if (!result.verificationToken) return;
            try {
              await addIdentifier(result.verificationToken);
              setNotice(t("identifierAdded"));
            } catch (caught) {
              setError(
                caught instanceof ApiError
                  ? localizeApiError(caught, t)
                  : t("identifierFailed"),
              );
            }
          }}
        />
      </section>
    </section>
  );
}
