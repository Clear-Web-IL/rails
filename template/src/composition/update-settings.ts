import { Forbidden, InvalidBooking } from "../core/errors";
import { canAdminister, type Principal } from "../modules/authentication/public";
import type {
  BusinessConfig,
  CapabilitySettings,
} from "../core/config";

export const updateSettings =
  (config: BusinessConfig) =>
  async (principal: Principal, patch: Partial<CapabilitySettings>) => {
    if (!canAdminister(principal)) throw new Forbidden();
    try {
      return await config.updateSettings(patch);
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking();
      throw error;
    }
  };

export type UpdateSettings = ReturnType<typeof updateSettings>;
