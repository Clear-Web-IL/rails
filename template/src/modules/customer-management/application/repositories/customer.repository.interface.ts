import type { CustomerProfile } from "@/src/modules/customer-management/entities/profile";

export type CustomerUpdate = {
  readonly displayName?: string;
  readonly phone?: string;
};

export interface CustomerUsage {
  customerInUse(id: string): Promise<boolean>;
}

export interface CustomerRepository {
  listProfiles(): Promise<CustomerProfile[]>;
  getProfile(id: string): Promise<CustomerProfile | null>;
  saveProfile(profile: CustomerProfile): Promise<CustomerProfile>;
  deleteProfile(id: string): Promise<boolean>;
}
