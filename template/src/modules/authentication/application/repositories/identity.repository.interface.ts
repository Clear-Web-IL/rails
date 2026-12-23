import type { Identity } from "@/src/modules/authentication/entities/principal";

export interface IdentityRepository {
  findByToken(token: string): Promise<Identity | null>;
}
