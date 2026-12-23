import type { Principal } from "../../authentication/public";
import type { ListProfiles } from "../application/use-cases/list-profiles.use-case";

export const listProfilesController =
  (list: ListProfiles) => async (principal: Principal) => {
    const profiles = await list(principal);
    return { profiles };
  };
