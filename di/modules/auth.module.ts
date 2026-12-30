import { createModule } from "@evyweb/ioctopus";

import { addIdentifierUseCase } from "@/src/application/use-cases/auth/add-identifier.use-case";
import { changePasswordUseCase } from "@/src/application/use-cases/auth/change-password.use-case";
import { cleanupExpiredGuestsUseCase } from "@/src/application/use-cases/auth/cleanup-expired-guests.use-case";
import { convertGuestUseCase } from "@/src/application/use-cases/auth/convert-guest.use-case";
import { createGuestUseCase } from "@/src/application/use-cases/auth/create-guest.use-case";
import { getAccountUseCase } from "@/src/application/use-cases/auth/get-account.use-case";
import { getPrincipalUseCase } from "@/src/application/use-cases/auth/get-principal.use-case";
import { listAccountsUseCase } from "@/src/application/use-cases/auth/list-accounts.use-case";
import { registerUseCase } from "@/src/application/use-cases/auth/register.use-case";
import { requestOtpUseCase } from "@/src/application/use-cases/auth/request-otp.use-case";
import { signInUseCase } from "@/src/application/use-cases/auth/sign-in.use-case";
import { signInWithOtpUseCase } from "@/src/application/use-cases/auth/sign-in-with-otp.use-case";
import { signOutUseCase } from "@/src/application/use-cases/auth/sign-out.use-case";
import { transferGuestUseCase } from "@/src/application/use-cases/auth/transfer-guest.use-case";
import { updateAccountUseCase } from "@/src/application/use-cases/auth/update-account.use-case";
import { OtpConsumerService } from "@/src/infrastructure/services/otp-consumer.service";
import { OtpDeliveryService } from "@/src/infrastructure/services/otp-delivery.service";
import { OtpService } from "@/src/infrastructure/services/otp.service";
import { PasswordHasherService } from "@/src/infrastructure/services/password-hasher.service";
import {
  getPrincipalController,
  signInController,
  signOutController,
} from "@/src/interface-adapters/controllers/auth/session.controller";
import { transactional } from "@/di/transactional";
import { DI_SYMBOLS } from "@/di/types";

export function createAuthModule() {
  const authModule = createModule();

  authModule.bind(DI_SYMBOLS.IPasswordHasher).toClass(PasswordHasherService);
  authModule
    .bind(DI_SYMBOLS.IOtpService)
    .toClass(OtpService, [DI_SYMBOLS.IPasswordHasher]);
  authModule.bind(DI_SYMBOLS.IOtpDeliveryService).toClass(OtpDeliveryService);
  authModule
    .bind(DI_SYMBOLS.IOtpConsumer)
    .toClass(OtpConsumerService, [
      DI_SYMBOLS.IOtpChallengesRepository,
      DI_SYMBOLS.IOtpService,
      DI_SYMBOLS.IUnitOfWork,
    ]);

  authModule
    .bind(DI_SYMBOLS.IRegisterUseCase)
    .toHigherOrderFunction(registerUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.ISessionsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IOtpConsumer,
      DI_SYMBOLS.IPasswordHasher,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.ICreateGuestUseCase)
    .toHigherOrderFunction(createGuestUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.ISessionsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IOtpConsumer,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.ISignInUseCase)
    .toHigherOrderFunction(signInUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.ISessionsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IPasswordHasher,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.ISignInWithOtpUseCase)
    .toHigherOrderFunction(signInWithOtpUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.ISessionsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IOtpConsumer,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.ISignOutUseCase)
    .toHigherOrderFunction(signOutUseCase, [DI_SYMBOLS.ISessionsRepository]);
  authModule
    .bind(DI_SYMBOLS.IRequestOtpUseCase)
    .toHigherOrderFunction(requestOtpUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IOtpChallengesRepository,
      DI_SYMBOLS.IOtpService,
      DI_SYMBOLS.IOtpDeliveryService,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.IGetPrincipalUseCase)
    .toHigherOrderFunction(getPrincipalUseCase, [
      DI_SYMBOLS.ISessionsRepository,
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.IGetAccountUseCase)
    .toHigherOrderFunction(getAccountUseCase, [DI_SYMBOLS.IAccountsRepository]);
  authModule
    .bind(DI_SYMBOLS.IListAccountsUseCase)
    .toHigherOrderFunction(listAccountsUseCase, [
      DI_SYMBOLS.IAccountsRepository,
    ]);
  authModule
    .bind(DI_SYMBOLS.IUpdateAccountUseCase)
    .toHigherOrderFunction(transactional(updateAccountUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IWorkersRepository,
    ]);
  authModule
    .bind(DI_SYMBOLS.IChangePasswordUseCase)
    .toHigherOrderFunction(changePasswordUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IPasswordHasher,
    ]);
  authModule
    .bind(DI_SYMBOLS.IConvertGuestUseCase)
    .toHigherOrderFunction(convertGuestUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.ISessionsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IOtpConsumer,
      DI_SYMBOLS.IPasswordHasher,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.IAddIdentifierUseCase)
    .toHigherOrderFunction(addIdentifierUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IOtpConsumer,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.ITransferGuestUseCase)
    .toHigherOrderFunction(transferGuestUseCase, [
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.ISessionsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IOtpConsumer,
      DI_SYMBOLS.IClockService,
    ]);
  authModule
    .bind(DI_SYMBOLS.ICleanupExpiredGuestsUseCase)
    .toHigherOrderFunction(transactional(cleanupExpiredGuestsUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.ISessionsRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IClockService,
    ]);

  authModule
    .bind(DI_SYMBOLS.ISignInController)
    .toHigherOrderFunction(signInController, [DI_SYMBOLS.ISignInUseCase]);
  authModule
    .bind(DI_SYMBOLS.ISignOutController)
    .toHigherOrderFunction(signOutController, [DI_SYMBOLS.ISignOutUseCase]);
  authModule
    .bind(DI_SYMBOLS.IGetPrincipalController)
    .toHigherOrderFunction(getPrincipalController, [DI_SYMBOLS.IGetPrincipalUseCase]);

  return authModule;
}
