import { eq } from "drizzle-orm";
import type { Database } from "@/src/core/database";
import type { CustomerRepository } from "@/src/modules/customer-management/application/repositories/customer.repository.interface";
import { namedProfile, type CustomerProfile } from "@/src/modules/customer-management/entities/profile";
import { customers } from "@/src/modules/customer-management/infrastructure/schema";

export class PostgresCustomers implements CustomerRepository {
  constructor(private readonly database: Database) {}

  async listProfiles() {
    const rows = await this.database.db.select().from(customers);
    return rows
      .map((row) => namedProfile(row.id, row.displayName, row.phone))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async getProfile(id: string) {
    const [row] = await this.database.db
      .select()
      .from(customers)
      .where(eq(customers.id, id));
    return row ? namedProfile(row.id, row.displayName, row.phone) : null;
  }

  async saveProfile(profile: CustomerProfile) {
    const saved = namedProfile(profile.id, profile.displayName, profile.phone);
    const [row] = await this.database.db
      .insert(customers)
      .values(saved)
      .onConflictDoUpdate({
        target: customers.id,
        set: { displayName: saved.displayName, phone: saved.phone },
      })
      .returning();
    return namedProfile(row.id, row.displayName, row.phone);
  }

  async deleteProfile(id: string) {
    const removed = await this.database.db
      .delete(customers)
      .where(eq(customers.id, id))
      .returning();
    return removed.length > 0;
  }
}
