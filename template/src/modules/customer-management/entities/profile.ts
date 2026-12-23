export type CustomerProfile = Readonly<{
  id: string;
  displayName: string;
  phone: string;
}>;

export function customerDisplayName(displayName: string): string {
  const name = displayName.trim();
  if (!name || name.length > 80) throw new RangeError("Invalid customer name");
  return name;
}

export function customerPhone(phone: string): string {
  const value = phone.trim();
  if (value.length > 32 || /[^\d+() -]/.test(value)) {
    throw new RangeError("Invalid phone");
  }
  return value;
}

export function namedProfile(
  id: string,
  displayName: string,
  phone: string,
): CustomerProfile {
  if (!id) throw new RangeError("Invalid customer");
  return {
    id,
    displayName: customerDisplayName(displayName),
    phone: customerPhone(phone),
  };
}
