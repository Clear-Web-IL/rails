import { z } from "zod";
import { InvalidAccount } from "@/src/core/errors";
import type { RequestOtp } from "@/src/modules/authentication/application/use-cases/request-otp.use-case";
import type { VerifyOtp } from "@/src/modules/authentication/application/use-cases/verify-otp.use-case";
import type { AddIdentifier } from "@/src/modules/authentication/application/use-cases/add-identifier.use-case";
import type { Principal } from "@/src/modules/authentication/entities/principal";

const requestBody = z.object({
  kind: z.enum(["email", "phone"]),
  value: z.string(),
  purpose: z.enum(["guest", "sign-in", "register", "add-identifier", "transfer"]),
});

const verifyBody = requestBody.extend({
  code: z.string(),
});

export const requestOtpController =
  (request: RequestOtp) => async (body: unknown, key?: string) => {
    const parsed = requestBody.safeParse(body);
    if (!parsed.success) throw new InvalidAccount();
    return request({ ...parsed.data, key });
  };

export const verifyOtpController =
  (verify: VerifyOtp) => async (body: unknown) => {
    const parsed = verifyBody.safeParse(body);
    if (!parsed.success) throw new InvalidAccount();
    return verify(parsed.data);
  };

export const addIdentifierController =
  (add: AddIdentifier) =>
  async (principal: Principal, body: unknown) => {
    const parsed = z.object({ verificationToken: z.string() }).safeParse(body);
    if (!parsed.success) throw new InvalidAccount();
    return add(principal, parsed.data.verificationToken);
  };
