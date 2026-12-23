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

export default function CustomersPage() {
  const { principal } = useSession();
  const { t } = useLocale();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selected, setSelected] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    const result = await api<{ profiles: Profile[] }>("/api/customers");
    setProfiles(result.profiles);
    const current = result.profiles.find((profile) => profile.id === selected) ?? result.profiles[0];
    if (current) {
      setSelected(current.id);
      setDisplayName(current.displayName);
      setPhone(current.phone);
    }
  };

  useEffect(() => {
    if (!principal || principal.role !== "administrator") return;
    let cancelled = false;
    (async () => {
      try {
        if (!cancelled) await load();
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? localizeApiError(caught.message, t)
              : t("customersFailed"),
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal, t]);

  if (!principal) return null;
  if (principal.role !== "administrator") {
    return (
      <p className="error" data-testid="customers-denied">
        {t("customersDenied")}
      </p>
    );
  }

  const choose = (id: string) => {
    const profile = profiles.find((item) => item.id === id);
    setSelected(id);
    setDisplayName(profile?.displayName ?? "");
    setPhone(profile?.phone ?? "");
    setNotice("");
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      await api<Profile>("/api/customers/" + selected, {
        method: "PATCH",
        body: JSON.stringify({ displayName, phone }),
      });
      await load();
      setNotice(t("customerSaved"));
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("customerSaveFailed"),
      );
    }
  };

  return (
    <section>
      <h1>{t("customers")}</h1>
      <ul>
        {profiles.map((profile) => (
          <li key={profile.id}>
            <button
              data-testid={"customer-" + profile.id}
              type="button"
              onClick={() => choose(profile.id)}
            >
              {profile.displayName}
            </button>
          </li>
        ))}
      </ul>
      {selected ? (
        <form onSubmit={submit}>
          <label>
            {t("name")}
            <input
              data-testid="customer-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </label>
          <label>
            {t("phone")}
            <input
              className="ltr-isolate"
              data-testid="customer-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <button data-testid="customer-save" type="submit">
            {t("saveCustomer")}
          </button>
        </form>
      ) : null}
      {notice ? <p data-testid="customer-notice">{notice}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
