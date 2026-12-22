import type { Identity } from "../../entities/principal";

export interface IdentityRepository {
  findByToken(token: string): Promise<Identity | null>;
}
