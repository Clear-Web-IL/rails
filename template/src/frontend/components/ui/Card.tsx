import type { ReactNode } from "react";

export function Card({
  children,
  className,
  testId,
}: {
  children: ReactNode;
  className?: string;
  testId?: string;
}) {
  return (
    <div className={["card", className].filter(Boolean).join(" ")} data-testid={testId}>
      {children}
    </div>
  );
}
