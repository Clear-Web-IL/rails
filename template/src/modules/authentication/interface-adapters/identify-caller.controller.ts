import type { IdentifyCaller } from "@/src/modules/authentication/application/use-cases/identify-caller.use-case";

export const identifyCallerController =
  (identify: IdentifyCaller) => async (token: string | null) =>
    identify(token);
