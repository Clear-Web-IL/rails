import { z } from "zod";
import { InvalidAccount } from "@/src/core/errors";
import type { Identity } from "@/src/modules/authentication/entities/principal";
import type { RecoverAccount } from "@/src/modules/authentication/application/use-cases/recover-account.use-case";
import type { RegisterAccount } from "@/src/modules/authentication/application/use-cases/register-account.use-case";
import type { ResetPassword } from "@/src/modules/authentication/application/use-cases/reset-password.use-case";
import type { SignInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
import type { SignOut } from "@/src/modules/authentication/application/use-cases/sign-out.use-case";
import type { Principal } from "@/src/modules/authentication/entities/principal";

const credentials = z.object({
  email: z.string().optional(),
  identifier: z.string().optional(),
  password: z.string(),
  verificationToken: z.string().optional(),
});

export const registerAccountController =
  (
    register: (input: {
      email?: string;
      identifier?: string;
      password: string;
      verificationToken?: string;
      displayName?: string;
    }) => ReturnType<RegisterAccount>,
  ) =>
  async (body: unknown) => {
    const parsed = credentials
      .extend({ displayName: z.string().optional() })
      .safeParse(body);
    if (!parsed.success || !parsed.data.verificationToken) {
      throw new InvalidAccount();
    }
    return register(parsed.data);
  };

export const signInController =
  (signIn: SignInWithPassword) => async (body: unknown) => {
    const parsed = credentials.safeParse(body);
    if (!parsed.success) throw new InvalidAccount();
    const identifier = parsed.data.identifier ?? parsed.data.email;
    if (!identifier) throw new InvalidAccount("invalid_identifier", "identifier");
    return signIn(identifier, parsed.data.password);
  };

export const signOutController =
  (end: SignOut) => async (token: string | null) =>
    end(token);

export const recoverAccountController =
  (recover: RecoverAccount) => async (body: unknown) => {
    const parsed = z.object({ email: z.string() }).safeParse(body);
    if (!parsed.success) throw new InvalidAccount();
    return recover(parsed.data.email);
  };

export const resetPasswordController =
  (reset: ResetPassword) => async (body: unknown) => {
    const parsed = z
      .object({ token: z.string().min(1), password: z.string() })
      .safeParse(body);
    if (!parsed.success) throw new InvalidAccount();
    await reset(parsed.data.token, parsed.data.password);
  };

type CreateAccountFn = (
  principal: Principal,
  input: { email: string; password: string; role: string; workerId?: string },
) => Promise<Identity>;

export const createAccountController =
  (create: CreateAccountFn) =>
  async (principal: Principal, body: unknown) => {
    const parsed = credentials
      .extend({
        role: z.string(),
        workerId: z.string().optional(),
      })
      .safeParse(body);
    if (!parsed.success || !parsed.data.email) throw new InvalidAccount();
    return create(principal, {
      email: parsed.data.email,
      password: parsed.data.password,
      role: parsed.data.role,
      workerId: parsed.data.workerId,
    });
  };
