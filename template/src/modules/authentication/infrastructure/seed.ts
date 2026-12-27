import type { Identity } from "@/src/modules/authentication/entities/principal";

export const localPassword = "local-password";

export const localAccounts = {
  dana: {
    id: "dana",
    role: "customer",
    email: "dana@example.test",
    password: localPassword,
  },
  yael: {
    id: "yael",
    role: "customer",
    email: "yael@example.test",
    password: localPassword,
  },
  noa: {
    id: "noa-staff",
    role: "worker",
    email: "noa@example.test",
    password: localPassword,
  },
  omar: {
    id: "omar-staff",
    role: "worker",
    email: "omar@example.test",
    password: localPassword,
  },
  admin: {
    id: "admin",
    role: "administrator",
    email: "admin@example.test",
    password: localPassword,
  },
} as const;

export const seededIdentities: readonly {
  email: string;
  password: string;
  identity: Identity;
}[] = Object.values(localAccounts).map((account) => ({
  email: account.email,
  password: account.password,
  identity: { id: account.id, role: account.role },
}));
