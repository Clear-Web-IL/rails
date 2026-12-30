import { Forbidden, InvalidBooking } from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import type {
  BusinessConfig,
  CapabilitySettings,
} from "@/src/core/config";

export const updateSettings =
  (config: BusinessConfig) =>
  async (principal: Principal, patch: Partial<CapabilitySettings>) => {
    if (!canAdminister(principal)) throw new Forbidden();
    try {
      return await config.updateSettings(patch);
    } catch (error) {
      if (error instanceof RangeError)
        throw new InvalidBooking("invalid_settings_update");
      throw error;
    }
  };

export type UpdateSettings = ReturnType<typeof updateSettings>;
