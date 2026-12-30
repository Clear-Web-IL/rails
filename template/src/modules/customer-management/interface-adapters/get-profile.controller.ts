import { z } from "zod";
import { InvalidBooking } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";
import type {
  GetOwnProfile,
  GetProfile,
} from "@/src/modules/customer-management/application/use-cases/get-profile.use-case";

export const getOwnProfileController =
  (getOwn: GetOwnProfile) => async (principal: Principal) => getOwn(principal);

export const getProfileController =
  (get: GetProfile) => async (principal: Principal, id: unknown) => {
    const parsed = z.string().min(1).safeParse(id);
    if (!parsed.success) throw new InvalidBooking("invalid_customer_query");
    return get(principal, parsed.data);
  };
