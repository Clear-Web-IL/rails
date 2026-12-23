export const serviceLanguages = ["en", "he"] as const;

export type ServiceLanguage = (typeof serviceLanguages)[number];

export type ServiceNames = Readonly<Record<ServiceLanguage, string>>;

export type Service = Readonly<{
  id: string;
  name: string;
  names: ServiceNames;
  durationMinutes: number;
}>;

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

export function namedService(
  id: string,
  name: string,
  durationMinutes: number,
  names?: Partial<ServiceNames>,
): Service {
  if (!id) throw new RangeError("Invalid service");
  const resolved = serviceNames(name, names);
  return {
    id,
    name: resolved.en,
    names: resolved,
    durationMinutes: serviceDuration(durationMinutes),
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
  update: {
    readonly name?: string;
    readonly names?: Partial<ServiceNames>;
    readonly durationMinutes?: number;
  },
): Service {
  const en = update.names?.en ?? update.name ?? current.name;
  const he =
    update.names?.he !== undefined ? update.names.he : current.names.he;
  return namedService(
    current.id,
    en,
    update.durationMinutes ?? current.durationMinutes,
    { en, he },
  );
}
