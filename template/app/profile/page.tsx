"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "../ui/api";
import { useSession } from "../ui/session";

type Profile = {
  id: string;
  displayName: string;
  phone: string;
};

export default function ProfilePage() {
  const { principal } = useSession();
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
          setError(caught instanceof ApiError ? caught.message : "Could not load profile");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal]);

  if (!principal) return null;
  if (principal.role !== "customer") {
    return (
      <p className="error" data-testid="profile-denied">
        Only customers can open their profile.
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
      setNotice("Profile saved");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save profile");
    }
  };

  return (
    <section>
      <h1>My profile</h1>
      <p className="muted">This profile is separate from your sign-in token.</p>
      {profile ? (
        <form onSubmit={submit}>
          <label>
            Name
            <input
              data-testid="profile-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </label>
          <label>
            Phone
            <input
              data-testid="profile-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <button data-testid="profile-save" type="submit">
            Save profile
          </button>
        </form>
      ) : (
        <p className="muted">Loading…</p>
      )}
      {notice ? <p data-testid="profile-notice">{notice}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
