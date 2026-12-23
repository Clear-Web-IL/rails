"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "./session";

export function Shell({ children }: { children: ReactNode }) {
  const { ready, principal, signOut } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!principal && pathname !== "/") router.replace("/");
  }, [pathname, principal, ready, router]);

  const links =
    principal?.role === "customer"
      ? [
          ["/book", "Book"],
          ["/appointments", "My appointments"],
          ["/profile", "Profile"],
        ]
      : principal?.role === "worker"
        ? [["/schedule", "Schedule"]]
        : principal?.role === "administrator"
          ? [
              ["/schedule", "Schedules"],
              ["/customers", "Customers"],
              ["/admin", "Settings"],
            ]
          : [];

  return (
    <>
      <header className="app-header">
        <strong>Barbershop</strong>
        <nav>
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {principal ? (
          <button
            className="secondary"
            type="button"
            onClick={() => {
              signOut();
              router.replace("/");
            }}
          >
            Sign out
          </button>
        ) : (
          <span className="muted">Local demo</span>
        )}
      </header>
      <main>{ready ? children : <p className="muted">Loading…</p>}</main>
    </>
  );
}
