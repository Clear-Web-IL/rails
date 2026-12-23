import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import type { Identity } from "@/src/modules/authentication/entities/principal";
import { seededIdentities } from "@/src/modules/authentication/infrastructure/seed";
import { hashToken } from "@/src/modules/authentication/infrastructure/token";

export class MemoryIdentity implements IdentityRepository {
  private readonly identities = new Map<string, Identity>(
    seededIdentities.map((entry) => [hashToken(entry.token), entry.identity]),
  );

  async findByToken(token: string) {
    return this.identities.get(hashToken(token)) ?? null;
  }
}
