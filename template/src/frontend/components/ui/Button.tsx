import type { ButtonHTMLAttributes } from "react";

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
}) {
  const next =
    variant === "secondary"
      ? ["secondary", className].filter(Boolean).join(" ")
      : className;
  return <button {...props} className={next} />;
}
