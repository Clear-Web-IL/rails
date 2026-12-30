import { localAccounts } from "@/src/modules/authentication/infrastructure/seed";
import { getInjection } from "@/src/composition/container";

export { localAccounts };

export type LocalAccountName = keyof typeof localAccounts;

export async function sessionToken(name: LocalAccountName) {
  return getInjection("identity").createSession(
    localAccounts[name].id,
    Number.MAX_SAFE_INTEGER,
  );
}

export const json = (token?: string) => ({
  ...(token ? { Authorization: "Bearer " + token } : {}),
  "Content-Type": "application/json",
});
