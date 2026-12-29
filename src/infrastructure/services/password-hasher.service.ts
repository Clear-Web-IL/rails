import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";

const scryptAsync = promisify(scrypt);

export class PasswordHasherService implements IPasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    const derived = (await scryptAsync(password, salt, 32)) as Buffer;
    return `${salt}:${derived.toString("hex")}`;
  }

  async verify(password: string, passwordHash: string): Promise<boolean> {
    const [salt, stored] = passwordHash.split(":");
    if (!salt || !stored) {
      return false;
    }
    const derived = (await scryptAsync(password, salt, 32)) as Buffer;
    const storedBuffer = Buffer.from(stored, "hex");
    return (
      storedBuffer.length === derived.length &&
      timingSafeEqual(storedBuffer, derived)
    );
  }
}
