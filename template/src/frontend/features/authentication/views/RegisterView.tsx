"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/frontend/lib/api";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { registerAccount } from "../api/auth.api";
import { GuestVerifyForm } from "../components/GuestVerifyForm";

export function RegisterView({ afterRegister }: { afterRegister: string }) {
  const { signIn } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const created = await registerAccount({
        password,
        displayName,
        verificationToken,
      });
      await signIn(created.token);
      router.replace(afterRegister);
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 409
          ? t("accountExists")
          : t("registerFailed"),
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="card stack">
      <h1>{t("register")}</h1>
      <p className="muted">{t("registerLead")}</p>
      {verificationToken ? null : (
        <GuestVerifyForm
          purpose="register"
          onVerified={(result) => {
            if (result.verificationToken) {
              setVerificationToken(result.verificationToken);
            }
          }}
        />
      )}
      <form className="stack" onSubmit={submit}>
        <label>
          {t("displayName")}
          <input
            data-testid="register-name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>
        <label>
          {t("password")}
          <input
            data-testid="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </label>
        <button
          data-testid="register-submit"
          disabled={pending || !verificationToken}
          type="submit"
        >
          {pending ? t("registering") : t("register")}
        </button>
      </form>
      <p>
        <Link href="/sign-in">{t("signIn")}</Link>
      </p>
      {error ? (
        <p className="error" data-testid="register-error">
          {error}
        </p>
      ) : null}
    </section>
  );
}
