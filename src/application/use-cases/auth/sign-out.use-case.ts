import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";

export type ISignOutUseCase = ReturnType<typeof signOutUseCase>;

export const signOutUseCase =
  (sessionsRepository: ISessionsRepository) =>
  async (sessionId: string): Promise<void> => {
    await sessionsRepository.delete(sessionId);
  };
