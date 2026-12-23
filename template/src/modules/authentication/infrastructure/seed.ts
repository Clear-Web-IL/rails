import type { Identity } from "@/src/modules/authentication/entities/principal";

export const localTokens = {
  dana: "local-dana",
  yael: "local-yael",
  noa: "local-noa",
  omar: "local-omar",
  admin: "local-admin",
} as const;

export const seededIdentities: readonly {
  token: string;
  identity: Identity;
}[] = [
  { token: localTokens.dana, identity: { id: "dana", role: "customer" } },
  { token: localTokens.yael, identity: { id: "yael", role: "customer" } },
  { token: localTokens.noa, identity: { id: "noa-staff", role: "worker" } },
  { token: localTokens.omar, identity: { id: "omar-staff", role: "worker" } },
  {
    token: localTokens.admin,
    identity: { id: "admin", role: "administrator" },
  },
];
