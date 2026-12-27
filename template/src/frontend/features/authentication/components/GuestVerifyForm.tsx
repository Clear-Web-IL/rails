"use client";

import { FormEvent, useEffect, useState } from "react";
import { fill } from "@/frontend/i18n/config";
import { feedbackMessage } from "@/frontend/lib/errors";
import { Status } from "@/frontend/components/feedback/Status";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { requestOtp, verifyOtp } from "../api/auth.api";

const RESEND_COOLDOWN_SECONDS = 60;

function identifierKindOf(value: string): "email" | "phone" {
  return value.includes("@") ? "email" : "phone";
}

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
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [otpHint, setOtpHint] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const sendCode = async () => {
    setPending(true);
    setError("");
    try {
      const requested = await requestOtp({
        kind: identifierKindOf(value),
        value,
        purpose,
      });
      setSent(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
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

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!value.trim()) {
      setError(t("identifierRequired"));
      return;
    }
    await sendCode();
  };

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const verified = await verifyOtp({
        kind: identifierKindOf(value),
        value,
        purpose,
        code,
      });
      if (verified.token) await signIn(verified.token);
      await onVerified(verified);
    } catch (caught) {
      setError(feedbackMessage(caught, t, "guestFailed"));
    } finally {
      setPending(false);
    }
  };

  const changeIdentifier = () => {
    setSent(false);
    setCode("");
    setOtpHint("");
    setError("");
    setCooldown(0);
  };

  return (
    <div className="stack">
      {sent ? (
        <form className="stack" onSubmit={verify}>
          <p className="muted" data-testid="otp-sent-to">
            {fill(t("otpSentTo"), { identifier: value })}
          </p>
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
          <div className="otp-helpers">
            <button
              className="secondary"
              data-testid="otp-resend"
              disabled={pending || cooldown > 0}
              type="button"
              onClick={() => void sendCode()}
            >
              {t("resendCode")}
            </button>
            <button
              className="secondary"
              data-testid="otp-change-identifier"
              disabled={pending}
              type="button"
              onClick={changeIdentifier}
            >
              {t("changeIdentifier")}
            </button>
          </div>
          {cooldown > 0 ? (
            <p className="muted" data-testid="otp-cooldown">
              {fill(t("resendCooldown"), { seconds: String(cooldown) })}
            </p>
          ) : null}
        </form>
      ) : (
        <form className="stack" onSubmit={send}>
          <label>
            {t("identifier")}
            <input
              className="ltr-isolate"
              data-testid="otp-identifier"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              autoComplete="username"
            />
          </label>
          <button data-testid="otp-send" disabled={pending} type="submit">
            {t("sendCode")}
          </button>
        </form>
      )}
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
