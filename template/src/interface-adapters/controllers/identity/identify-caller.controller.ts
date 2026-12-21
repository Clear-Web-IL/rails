import type { IdentifyCaller } from "../../../application/use-cases/identity/identify-caller.use-case";

export const identifyCallerController =
  (identify: IdentifyCaller) => async (token: string | null) =>
    identify(token);
