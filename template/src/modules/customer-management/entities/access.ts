import { canAdminister, type Principal } from "@/src/modules/authentication/public";

export function canListProfiles(principal: Principal): boolean {
  return canAdminister(principal);
}

export function canReadOwnProfile(principal: Principal): boolean {
  return principal.role === "customer";
}

export function canReadProfile(
  principal: Principal,
  customerId: string,
): boolean {
  if (canAdminister(principal)) return true;
  return principal.role === "customer" && principal.id === customerId;
}
