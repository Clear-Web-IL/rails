import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function SkipLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="skip-link" href={href}>
      {children}
    </a>
  );
}

export function Button({
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" }) {
  return <button {...props} className={variant === "secondary" ? "secondary" : props.className} />;
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label>
      {label}
      {children}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} />;
}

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
