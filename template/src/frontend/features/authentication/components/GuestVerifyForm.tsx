"use client";

import { FormEvent, useState } from "react";
import { feedbackMessage } from "@/frontend/lib/errors";
import { Status } from "@/frontend/components/feedback/Status";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { requestOtp, verifyOtp } from "../api/auth.api";

export function GuestVerifyForm({
  purpose,
  onVerified,
}: {
  purpose: "guest" | "sign-in" | "register" | "add-identifier" | "transfer";
  onVerified: (result: {
    token?: string;
    verificationToken?: string;
    otp?: string;
  }) => Promise<void> | void;
}) {
  const { signIn } = useSession();
  const { t } = useLocale();
  const [kind, setKind] = useState<"email" | "phone">("email");
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [otpHint, setOtpHint] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const requested = await requestOtp({ kind, value, purpose });
      if (requested.otp) {
        setOtpHint(requested.otp);
        setCode(requested.otp);
      }
    } catch (caught) {
      setError(feedbackMessage(caught, t, "guestFailed"));
    } finally {
      setPending(false);
    }
  };

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const verified = await verifyOtp({ kind, value, purpose, code });
      if (verified.token) await signIn(verified.token);
      await onVerified(verified);
    } catch (caught) {
      setError(feedbackMessage(caught, t, "guestFailed"));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="stack">
      <form className="stack" onSubmit={send}>
        <label>
          {t("identifierKind")}
          <select
            data-testid="otp-kind"
            value={kind}
            onChange={(event) =>
              setKind(event.target.value === "phone" ? "phone" : "email")
            }
          >
            <option value="email">{t("email")}</option>
            <option value="phone">{t("phone")}</option>
          </select>
        </label>
        <label>
          {kind === "phone" ? t("phone") : t("email")}
          <input
            className="ltr-isolate"
            data-testid="otp-identifier"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <button data-testid="otp-send" disabled={pending} type="submit">
          {t("sendCode")}
        </button>
      </form>
      <form className="stack" onSubmit={verify}>
        <label>
          {t("verificationCode")}
          <input
            className="ltr-isolate"
            data-testid="otp-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        <button data-testid="otp-verify" disabled={pending} type="submit">
          {t("verifyCode")}
        </button>
      </form>
      {otpHint ? (
        <p className="muted" data-testid="otp-hint">
          {otpHint}
        </p>
      ) : null}
      {error ? (
        <Status kind="error" testId="otp-error">
          {error}
        </Status>
      ) : null}
    </div>
  );
}
