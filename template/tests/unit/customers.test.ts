import { describe, expect, it } from "vitest";
import { Forbidden, InvalidBooking, UnknownCustomer } from "@/src/core/errors";
import { getOwnProfile, getProfile } from "@/src/modules/customer-management/application/use-cases/get-profile.use-case";
import { listProfiles } from "@/src/modules/customer-management/application/use-cases/list-profiles.use-case";
import { updateProfile } from "@/src/modules/customer-management/application/use-cases/update-profile.use-case";
import type { CustomerRepository } from "@/src/modules/customer-management/application/repositories/customer.repository.interface";
import {
  canListProfiles,
  canReadOwnProfile,
  canReadProfile,
} from "@/src/modules/customer-management/entities/access";
import { namedProfile } from "@/src/modules/customer-management/entities/profile";
import type { Principal } from "@/src/modules/authentication/public";

const dana: Principal = { id: "dana", role: "customer", workerIds: [] };
const yael: Principal = { id: "yael", role: "customer", workerIds: [] };
const noa: Principal = { id: "noa-staff", role: "worker", workerIds: ["noa"] };
const admin: Principal = { id: "admin", role: "administrator", workerIds: [] };

function memoryCustomers(): CustomerRepository {
  const profiles = new Map([
    ["dana", namedProfile("dana", "Dana", "")],
    ["yael", namedProfile("yael", "Yael", "")],
  ]);
  return {
    async listProfiles() {
      return [...profiles.values()];
    },
    async getProfile(id) {
      return profiles.get(id) ?? null;
    },
    async saveProfile(profile) {
      profiles.set(profile.id, profile);
      return profile;
    },
  };
}

describe("customer profiles", () => {
  it("rejects an empty display name", () => {
    expect(() => namedProfile("dana", "  ", "")).toThrow(RangeError);
  });

  it("keeps profile access distinct from appointment ownership", () => {
    expect(canReadOwnProfile(dana)).toBe(true);
    expect(
      canReadOwnProfile({ id: "guest", role: "customer", workerIds: [], guest: true }),
    ).toBe(false);
    expect(canReadOwnProfile(admin)).toBe(false);
    expect(canListProfiles(admin)).toBe(true);
    expect(canListProfiles(dana)).toBe(false);
    expect(canReadProfile(dana, "dana")).toBe(true);
    expect(canReadProfile(dana, "yael")).toBe(false);
    expect(canReadProfile(admin, "yael")).toBe(true);
    expect(canReadProfile(noa, "dana")).toBe(false);
  });

  it("lets a customer read and update only their own profile", async () => {
    const customers = memoryCustomers();
    expect(await getOwnProfile(customers)(dana)).toMatchObject({
      id: "dana",
      displayName: "Dana",
    });
    const updated = await updateProfile(customers)(dana, "dana", {
      displayName: "Dana Cohen",
      phone: "050-0000000",
    });
    expect(updated).toEqual({
      id: "dana",
      displayName: "Dana Cohen",
      phone: "050-0000000",
    });
    await expect(getProfile(customers)(yael, "dana")).rejects.toBeInstanceOf(
      UnknownCustomer,
    );
    await expect(
      updateProfile(customers)(yael, "dana", { displayName: "Hijack" }),
    ).rejects.toBeInstanceOf(UnknownCustomer);
    expect(await customers.getProfile("dana")).toMatchObject({
      displayName: "Dana Cohen",
    });
  });

  it("lets an administrator list profiles and denies workers", async () => {
    const customers = memoryCustomers();
    expect(await listProfiles(customers)(admin)).toHaveLength(2);
    await expect(listProfiles(customers)(dana)).rejects.toBeInstanceOf(Forbidden);
    await expect(getOwnProfile(customers)(noa)).rejects.toBeInstanceOf(Forbidden);
    await expect(getProfile(customers)(noa, "dana")).rejects.toBeInstanceOf(
      Forbidden,
    );
  });

  it("rejects an invalid update and leaves the stored profile unchanged", async () => {
    const customers = memoryCustomers();
    await expect(
      updateProfile(customers)(dana, "dana", { displayName: "" }),
    ).rejects.toBeInstanceOf(InvalidBooking);
    expect(await customers.getProfile("dana")).toMatchObject({
      displayName: "Dana",
    });
  });
});
