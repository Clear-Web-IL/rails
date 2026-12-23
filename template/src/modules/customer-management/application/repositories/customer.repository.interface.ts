import type { CustomerProfile } from "../../entities/profile";

export type CustomerUpdate = {
  readonly displayName?: string;
  readonly phone?: string;
};

export interface CustomerRepository {
  listProfiles(): Promise<CustomerProfile[]>;
  getProfile(id: string): Promise<CustomerProfile | null>;
  saveProfile(profile: CustomerProfile): Promise<CustomerProfile>;
}
