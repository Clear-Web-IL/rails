import type { ReactNode } from "react";

export function Status({
  kind,
  children,
  testId,
}: {
  kind: "loading" | "empty" | "error" | "ok";
  children: ReactNode;
  testId?: string;
}) {
  const className = kind === "error" ? "error" : kind === "ok" ? "ok" : "muted";
  return (
    <p className={className} data-testid={testId} role={kind === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
