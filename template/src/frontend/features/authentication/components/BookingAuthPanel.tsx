"use client";

import Link from "next/link";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { GuestVerifyForm } from "./GuestVerifyForm";
import { SignInForm } from "./SignInForm";

export function BookingAuthPanel({
  allowGuest,
  destination,
  onAuthenticated,
}: {
  allowGuest: boolean;
  destination: (role: string) => string;
  onAuthenticated: () => void;
}) {
  const { t } = useLocale();

  return (
    <div className="stack">
      {allowGuest ? (
        <>
          <p className="muted">{t("otpSignInLead")}</p>
          <GuestVerifyForm purpose="guest" onVerified={onAuthenticated} />
        </>
      ) : (
        <>
          <p className="muted">{t("otpAccountLead")}</p>
          <GuestVerifyForm purpose="sign-in" onVerified={onAuthenticated} />
        </>
      )}
      <h3>{t("signIn")}</h3>
      <SignInForm destination={destination} />
      <p>
        <Link href="/register" data-testid="booking-register">
          {t("register")}
        </Link>
      </p>
    </div>
  );
}
