import type { IdentityRepository } from "../../application/repositories/identity.repository.interface";
import type { Principal } from "../../entities/models/principal";
import { barbershop } from "../catalog/barbershop";
import { hashToken } from "../identity/token";

export class MemoryIdentity implements IdentityRepository {
  private readonly principals = new Map<string, Principal>(
    barbershop.identities.map((entry) => [
      hashToken(entry.token),
      entry.principal,
    ]),
  );

  async findByToken(token: string) {
    return this.principals.get(hashToken(token)) ?? null;
  }
}
