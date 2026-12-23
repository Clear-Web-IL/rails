import { getInjection } from "@/src/composition/container";

type CustomerLookup = {
  getProfile(id: string): Promise<{ displayName: string } | null>;
};

export async function ownerDisplayName(ownerId: string | null) {
  if (!ownerId) return null;
  try {
    const customers = (getInjection as (key: string) => unknown)(
      "customers",
    ) as CustomerLookup | undefined;
    const profile = await customers?.getProfile(ownerId);
    const name = profile?.displayName.trim();
    return name || null;
  } catch {
    return null;
  }
}
