"use client";

import { FormEvent, useEffect, useMemo, useState, type ReactNode } from "react";
import { Card, Modal } from "@/frontend/components/ui";
import { ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import {
  deleteCustomer,
  fetchCustomers,
  updateCustomer,
} from "../api/customers.api";
import type { Profile } from "../types/profile";

export function CustomersView({
  renderHistory,
}: {
  renderHistory?: (customerId: string) => ReactNode;
}) {
  const { principal } = useSession();
  const { t } = useLocale();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [removing, setRemoving] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async (keepId?: string) => {
    const result = await fetchCustomers();
    setProfiles(result.profiles);
    const current =
      result.profiles.find((profile) => profile.id === (keepId ?? selected)) ??
      null;
    if (current) {
      setSelected(current.id);
      setDisplayName(current.displayName);
      setPhone(current.phone);
    } else {
      setSelected("");
      setDisplayName("");
      setPhone("");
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
              ? localizeApiError(caught, t)
              : t("customersFailed"),
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal, t]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return profiles;
    return profiles.filter((profile) =>
      [profile.displayName, profile.phone, profile.id]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [profiles, query]);

  const current = profiles.find((profile) => profile.id === selected) ?? null;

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

  const closeProfile = () => {
    setSelected("");
    setDisplayName("");
    setPhone("");
    setNotice("");
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      await updateCustomer(selected, { displayName, phone });
      await load(selected);
      setNotice(t("customerSaved"));
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("customerSaveFailed"),
      );
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    setError("");
    setNotice("");
    try {
      await deleteCustomer(removing.id);
      setRemoving(null);
      await load();
      setNotice(t("customerRemoved"));
    } catch (caught) {
      setRemoving(null);
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("customerRemoveFailed"),
      );
    }
  };

  return (
    <section className="stack">
      <h1>{t("customers")}</h1>
      <label>
        {t("customerSearch")}
        <input
          data-testid="customer-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="customer-list">
        {visible.map((profile) => (
          <Card key={profile.id} className="customer-list-item">
            <button
              data-testid={"customer-" + profile.id}
              type="button"
              className="secondary customer-list-open"
              onClick={() => choose(profile.id)}
            >
              <span>{profile.displayName}</span>
              <span className="muted ltr-isolate">{profile.phone || "—"}</span>
            </button>
          </Card>
        ))}
      </div>
      {notice && !current ? <p data-testid="customer-notice">{notice}</p> : null}
      {error && !current ? <p className="error">{error}</p> : null}
      <Modal
        open={current !== null}
        title={current?.displayName ?? t("customers")}
        closeLabel={t("close")}
        onClose={closeProfile}
        testId="customer-modal"
      >
        {current ? (
          <div data-testid="customer-card" className="stack">
            <p>
              {t("customerId")}:{" "}
              <span className="ltr-isolate">{current.id}</span>
            </p>
            <form className="stack" onSubmit={submit}>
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
            {renderHistory ? renderHistory(current.id) : null}
            <button
              type="button"
              data-testid={"remove-customer-" + current.id}
              onClick={() => setRemoving(current)}
            >
              {t("removeCustomer")}
            </button>
            {notice ? <p data-testid="customer-notice">{notice}</p> : null}
            {error ? <p className="error">{error}</p> : null}
          </div>
        ) : null}
      </Modal>
      <Modal
        open={removing !== null}
        title={t("removeCustomer")}
        closeLabel={t("close")}
        onClose={() => setRemoving(null)}
        testId="remove-customer-modal"
      >
        <div className="stack">
          <p>{t("confirmRemoveCustomer")}</p>
          <button
            data-testid="confirm-remove-customer"
            type="button"
            onClick={confirmRemove}
          >
            {t("removeCustomer")}
          </button>
        </div>
      </Modal>
    </section>
  );
}
