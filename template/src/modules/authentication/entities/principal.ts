export type Role = "customer" | "worker" | "administrator";

export type Identity = Readonly<{
  id: string;
  role: Role;
}>;

export type Principal = Readonly<{
  id: string;
  role: Role;
  workerIds: readonly string[];
}>;

export function canAdminister(principal: Principal): boolean {
  return principal.role === "administrator";
}
