import type { Principal } from "@/src/modules/authentication/public";
import type { ListProfiles } from "@/src/modules/customer-management/application/use-cases/list-profiles.use-case";

export const listProfilesController =
  (list: ListProfiles) => async (principal: Principal) => {
    const profiles = await list(principal);
    return { profiles };
  };
