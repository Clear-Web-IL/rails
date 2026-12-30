import type { CustomerRepository } from "@/src/modules/customer-management/application/repositories/customer.repository.interface";
import { namedProfile, type CustomerProfile } from "@/src/modules/customer-management/entities/profile";
import { seededProfiles } from "@/src/modules/customer-management/infrastructure/seed";

export class MemoryCustomers implements CustomerRepository {
  private readonly profiles = new Map<string, CustomerProfile>(
    seededProfiles.map((profile) => [profile.id, { ...profile }]),
  );

  async listProfiles() {
    return [...this.profiles.values()]
      .map((profile) => ({ ...profile }))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async getProfile(id: string) {
    const profile = this.profiles.get(id);
    return profile ? { ...profile } : null;
  }

  async saveProfile(profile: CustomerProfile) {
    const saved = namedProfile(profile.id, profile.displayName, profile.phone);
    this.profiles.set(saved.id, saved);
    return { ...saved };
  }

  async deleteProfile(id: string) {
    return this.profiles.delete(id);
  }
}
