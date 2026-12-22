import type { IdentityRepository } from "../application/repositories/identity.repository.interface";
import type { Identity } from "../entities/principal";
import { seededIdentities } from "./seed";
import { hashToken } from "./token";

export class MemoryIdentity implements IdentityRepository {
  private readonly identities = new Map<string, Identity>(
    seededIdentities.map((entry) => [hashToken(entry.token), entry.identity]),
  );

  async findByToken(token: string) {
    return this.identities.get(hashToken(token)) ?? null;
  }
}
