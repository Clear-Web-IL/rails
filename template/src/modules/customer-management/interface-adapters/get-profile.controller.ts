import { z } from "zod";
import { InvalidBooking } from "../../../core/errors";
import type { Principal } from "../../authentication/public";
import type {
  GetOwnProfile,
  GetProfile,
} from "../application/use-cases/get-profile.use-case";

export const getOwnProfileController =
  (getOwn: GetOwnProfile) => async (principal: Principal) => getOwn(principal);

export const getProfileController =
  (get: GetProfile) => async (principal: Principal, id: unknown) => {
    const parsed = z.string().min(1).safeParse(id);
    if (!parsed.success) throw new InvalidBooking();
    return get(principal, parsed.data);
  };
