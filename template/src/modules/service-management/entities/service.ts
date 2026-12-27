export const serviceLanguages = ["en", "he"] as const;

export type ServiceLanguage = (typeof serviceLanguages)[number];

export type ServiceNames = Readonly<Record<ServiceLanguage, string>>;

export type ServiceDetails = Readonly<{
  price: number;
  image: string;
  description: string;
}>;

export type Service = Readonly<{
  id: string;
  name: string;
  names: ServiceNames;
  durationMinutes: number;
  price: number;
  image: string;
  description: string;
}>;

export type ServiceUpdate = {
  readonly name?: string;
  readonly names?: Partial<ServiceNames>;
  readonly durationMinutes?: number;
  readonly price?: number;
  readonly image?: string;
  readonly description?: string;
};

export function serviceDuration(durationMinutes: number): number {
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw new RangeError("Invalid duration");
  }
  return durationMinutes;
}

export function serviceName(name: string): string {
  if (!name) throw new RangeError("Invalid service");
  return name;
}

export function serviceNames(
  name: string,
  names?: Partial<ServiceNames>,
): ServiceNames {
  const en = serviceName(names?.en ?? name);
  const hebrew = names?.he;
  return {
    en,
    he: hebrew ? serviceName(hebrew) : "",
  };
}

export function servicePrice(price: number): number {
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000) {
    throw new RangeError("Invalid price");
  }
  const cents = Math.round(price * 100);
  if (Math.abs(price * 100 - cents) > 1e-6) {
    throw new RangeError("Invalid price");
  }
  return cents / 100;
}

export function servicePriceCents(price: number): number {
  return Math.round(servicePrice(price) * 100);
}

export function serviceDescription(description: string): string {
  const value = description.trim();
  if (value.length > 500) throw new RangeError("Invalid description");
  return value;
}

export function serviceImage(image: string): string {
  const value = image.trim();
  if (!value) return "";
  if (value.length > 280_000) throw new RangeError("Invalid image");
  if (/^https?:\/\/[^\s]+$/i.test(value) && value.length <= 2048) return value;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)) {
    return value;
  }
  throw new RangeError("Invalid image");
}

export function serviceDetails(
  details?: Partial<ServiceDetails>,
): ServiceDetails {
  return {
    price: servicePrice(details?.price ?? 0),
    image: serviceImage(details?.image ?? ""),
    description: serviceDescription(details?.description ?? ""),
  };
}

export function namedService(
  id: string,
  name: string,
  durationMinutes: number,
  names?: Partial<ServiceNames>,
  details?: Partial<ServiceDetails>,
): Service {
  if (!id) throw new RangeError("Invalid service");
  const resolved = serviceNames(name, names);
  return {
    id,
    name: resolved.en,
    names: resolved,
    durationMinutes: serviceDuration(durationMinutes),
    ...serviceDetails(details),
  };
}

export function localizedServiceName(
  service: Pick<Service, "name" | "names">,
  language: string,
): string {
  if (language === "he") {
    const hebrew = service.names?.he?.trim();
    if (hebrew) return hebrew;
  }
  const english = service.names?.en?.trim();
  return english || service.name;
}

export function applyServiceUpdate(
  current: Service,
  update: ServiceUpdate,
): Service {
  const en = update.names?.en ?? update.name ?? current.name;
  const he =
    update.names?.he !== undefined ? update.names.he : current.names.he;
  return namedService(
    current.id,
    en,
    update.durationMinutes ?? current.durationMinutes,
    { en, he },
    {
      price: update.price !== undefined ? update.price : current.price,
      image: update.image !== undefined ? update.image : current.image,
      description:
        update.description !== undefined
          ? update.description
          : current.description,
    },
  );
}
