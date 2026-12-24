export type { Identity, Principal, Role } from "@/src/modules/authentication/entities/principal";
export { canAdminister, isGuest } from "@/src/modules/authentication/entities/principal";
export type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
export type { IdentifyCaller } from "@/src/modules/authentication/application/use-cases/identify-caller.use-case";
export type { RegisterAccount } from "@/src/modules/authentication/application/use-cases/register-account.use-case";
export type { SignInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
