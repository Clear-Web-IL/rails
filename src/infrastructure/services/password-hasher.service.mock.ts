import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";

export class PasswordHasherMock implements IPasswordHasher {
  async hash(password: string): Promise<string> {
    return `hashed:${password}`;
  }

  async verify(password: string, passwordHash: string): Promise<boolean> {
    return passwordHash === `hashed:${password}`;
  }
}
