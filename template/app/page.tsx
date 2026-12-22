"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "./ui/api";
import { useSession } from "./ui/session";

const demos = [
  ["local-dana", "Dana, customer"],
  ["local-yael", "Yael, customer"],
  ["local-noa", "Noa, worker"],
  ["local-omar", "Omar, worker"],
  ["local-admin", "Administrator"],
] as const;

export default function SignInPage() {
  const { principal, signIn } = useSession();
  const router = useRouter();
  const [token, setToken] = useState("local-dana");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const go = (role: string) => {
    if (role === "customer") router.replace("/book");
    else router.replace("/schedule");
  };

  useEffect(() => {
    if (principal) go(principal.role);
  }, [principal]);

  if (principal) {
    return <p className="muted">Signed in. Opening the booking desk…</p>;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const next = await signIn(token.trim());
      go(next.role);
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 401
          ? "That token was not recognized."
          : "Sign-in failed.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="card stack">
      <h1>Sign in</h1>
      <p className="muted">
        Use a local demo token. These tokens are demo credentials, not
        production secrets. The server resolves the caller; the browser never
        sends a role as proof of authority.
      </p>
      <form className="stack" onSubmit={submit}>
        <label>
          Access token
          <input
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
              {label}
            </button>
          ))}
        </div>
        <button data-testid="sign-in-submit" disabled={pending} type="submit">
          {pending ? "Signing in…" : "Sign in"}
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
