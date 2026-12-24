export type Role = "customer" | "worker" | "administrator";

export type Identity = Readonly<{
  id: string;
  role: Role;
  guest?: boolean;
}>;

export type Principal = Readonly<{
  id: string;
  role: Role;
  workerIds: readonly string[];
  guest?: boolean;
}>;

export function isGuest(principal: { guest?: boolean }): boolean {
  return principal.guest === true;
}

export function canAdminister(principal: Principal): boolean {
  return principal.role === "administrator";
}
