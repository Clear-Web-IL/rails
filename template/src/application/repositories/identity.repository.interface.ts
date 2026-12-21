import type { Principal } from "../../entities/models/principal";

export interface IdentityRepository {
  findByToken(token: string): Promise<Principal | null>;
}
