export type UiArea = "public" | "customer" | "staff";
export type UiRole = "anonymous" | "customer" | "worker" | "administrator";

export type UiNavItem = {
  href: string;
  label: string;
  area: UiArea;
  roles: UiRole[];
  module: string | null;
};

export type UiRoute = {
  path: string;
  file: string;
  area: UiArea;
  module: string | null;
};

export const uiRoutes: UiRoute[] = [
  { path: "/", file: "app/(site)/page.tsx", area: "public", module: null },
  { path: "/about", file: "app/(site)/about/page.tsx", area: "public", module: null },
  { path: "/contact", file: "app/(site)/contact/page.tsx", area: "public", module: null },
  { path: "/privacy-policy", file: "app/(site)/privacy-policy/page.tsx", area: "public", module: null },
  { path: "/accessibility-statement", file: "app/(site)/accessibility-statement/page.tsx", area: "public", module: null },
  { path: "/terms-of-use", file: "app/(site)/terms-of-use/page.tsx", area: "public", module: null },
  { path: "/sign-in", file: "app/(site)/sign-in/page.tsx", area: "public", module: "authentication" },
  { path: "/register", file: "app/(site)/register/page.tsx", area: "public", module: "authentication" },
  { path: "/recover", file: "app/(site)/recover/page.tsx", area: "public", module: "authentication" },
  { path: "/reset", file: "app/(site)/reset/page.tsx", area: "public", module: "authentication" },
  { path: "/services", file: "app/(site)/services/page.tsx", area: "public", module: "service-management" },
  { path: "/book", file: "app/(customer)/book/page.tsx", area: "customer", module: "appointment-management" },
  { path: "/appointments", file: "app/(customer)/appointments/page.tsx", area: "customer", module: "appointment-management" },
  { path: "/appointments/[id]", file: "app/(customer)/appointments/[id]/page.tsx", area: "customer", module: "appointment-management" },
  { path: "/profile", file: "app/(customer)/profile/page.tsx", area: "customer", module: "customer-management" },
  { path: "/schedule", file: "app/(staff)/schedule/page.tsx", area: "staff", module: "appointment-management" },
  { path: "/customers", file: "app/(staff)/customers/page.tsx", area: "staff", module: "customer-management" },
  { path: "/admin", file: "app/(staff)/admin/page.tsx", area: "staff", module: "service-management" },
];

export const uiNav: UiNavItem[] = [
  { href: "/", label: "home", area: "public", roles: ["anonymous", "customer", "worker", "administrator"], module: null },
  { href: "/about", label: "about", area: "public", roles: ["anonymous", "customer", "worker", "administrator"], module: null },
  { href: "/services", label: "services", area: "public", roles: ["anonymous", "customer", "worker", "administrator"], module: "service-management" },
  { href: "/contact", label: "contact", area: "public", roles: ["anonymous", "customer", "worker", "administrator"], module: null },
  { href: "/sign-in", label: "signIn", area: "public", roles: ["anonymous"], module: "authentication" },
  { href: "/book", label: "book", area: "customer", roles: ["customer"], module: "appointment-management" },
  { href: "/appointments", label: "appointments", area: "customer", roles: ["customer"], module: "appointment-management" },
  { href: "/profile", label: "profile", area: "customer", roles: ["customer"], module: "customer-management" },
  { href: "/schedule", label: "schedule", area: "staff", roles: ["worker"], module: "appointment-management" },
  { href: "/schedule", label: "schedules", area: "staff", roles: ["administrator"], module: "appointment-management" },
  { href: "/customers", label: "customers", area: "staff", roles: ["administrator"], module: "customer-management" },
  { href: "/admin", label: "settings", area: "staff", roles: ["administrator"], module: "service-management" },
];

export function hasRoute(path: string) {
  return uiRoutes.some((route) => route.path === path);
}
