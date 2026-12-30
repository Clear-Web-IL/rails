"use client";

import Link from "next/link";
import { Tabs } from "@/frontend/components/ui";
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
    <Tabs
      label={t("signIn")}
      defaultTab="otp"
      tabs={[
        {
          id: "otp",
          label: t("otpTab"),
          panel: (
            <div className="stack">
              <p className="muted">
                {allowGuest ? t("otpSignInLead") : t("otpAccountLead")}
              </p>
              <GuestVerifyForm
                purpose={allowGuest ? "guest" : "sign-in"}
                onVerified={onAuthenticated}
              />
            </div>
          ),
        },
        {
          id: "password",
          label: t("registeredTab"),
          panel: (
            <div className="stack">
              <p className="muted">{t("signInLead")}</p>
              <SignInForm destination={destination} />
              <p>
                <Link href="/register" data-testid="booking-register">
                  {t("register")}
                </Link>
              </p>
            </div>
          ),
        },
      ]}
    />
  );
}
