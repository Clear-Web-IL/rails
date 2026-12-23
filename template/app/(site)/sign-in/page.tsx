"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/utils/api";
import { hasRoute } from "@/utils/contributions";
import { useLocale } from "@/ui/locale";
import { useSession } from "@/ui/session";

const demos = [
  ["local-dana", "demoDana"],
  ["local-yael", "demoYael"],
  ["local-noa", "demoNoa"],
  ["local-omar", "demoOmar"],
  ["local-admin", "demoAdmin"],
] as const;

function destination(role: string) {
  if (role === "customer") {
    if (hasRoute("/book")) return "/book";
    if (hasRoute("/profile")) return "/profile";
    return "/";
  }
  if (hasRoute("/schedule")) return "/schedule";
  if (hasRoute("/customers")) return "/customers";
  if (hasRoute("/admin")) return "/admin";
  return "/";
}

export default function SignInPage() {
  const { principal, signIn } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const [token, setToken] = useState("local-dana");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (principal) router.replace(destination(principal.role));
  }, [principal, router]);

  if (principal) {
    return <p className="muted">{t("loading")}</p>;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const next = await signIn(token.trim());
      router.replace(destination(next.role));
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 401
          ? t("tokenRejected")
          : t("signInFailed"),
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="card stack">
      <h1>{t("signIn")}</h1>
      <p className="muted">{t("signInLead")}</p>
      <form className="stack" onSubmit={submit}>
        <label>
          {t("accessToken")}
          <input
            className="ltr-isolate"
            data-testid="sign-in-token"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="off"
          />
        </label>
        <div className="row">
          {demos.map(([value, label]) => (
            <button
              key={value}
              className="secondary"
              type="button"
              data-testid={"demo-" + value}
              onClick={() => setToken(value)}
            >
              {t(label)}
            </button>
          ))}
        </div>
        <button data-testid="sign-in-submit" disabled={pending} type="submit">
          {pending ? t("signingIn") : t("signIn")}
        </button>
      </form>
      {error ? (
        <p className="error" data-testid="sign-in-error">
          {error}
        </p>
      ) : null}
    </section>
  );
}
