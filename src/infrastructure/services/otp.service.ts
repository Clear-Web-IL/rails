import { randomInt } from "node:crypto";

import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";

export class OtpService implements IOtpService {
  constructor(private readonly passwordHasher: IPasswordHasher) {}

  generateCode(): string {
    return String(randomInt(0, 1_000_000)).padStart(6, "0");
  }

  hash(code: string): Promise<string> {
    return this.passwordHasher.hash(code);
  }

  verify(code: string, codeHash: string): Promise<boolean> {
    return this.passwordHasher.verify(code, codeHash);
  }
}
