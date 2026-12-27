"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { GuestVerifyForm } from "../components/GuestVerifyForm";
import { SignInForm } from "../components/SignInForm";

export function SignInView({
  destination,
}: {
  destination: (role: string) => string;
}) {
  const { principal } = useSession();
  const { t } = useLocale();
  const router = useRouter();

  useEffect(() => {
    if (principal) router.replace(destination(principal.role));
  }, [destination, principal, router]);

  if (principal) {
    return <p className="muted">{t("loading")}</p>;
  }

  return (
    <section className="card stack">
      <h1>{t("signIn")}</h1>
      <p className="muted">{t("signInLead")}</p>
      <SignInForm destination={destination} />
      <p className="muted">{t("otpAccountLead")}</p>
      <GuestVerifyForm purpose="sign-in" onVerified={() => undefined} />
      <p>
        <Link href="/register">{t("register")}</Link>
        {" · "}
        <Link href="/recover">{t("recover")}</Link>
      </p>
    </section>
  );
}
