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
