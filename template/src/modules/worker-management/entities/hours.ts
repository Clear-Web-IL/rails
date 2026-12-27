export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const workerLanguages = ["en", "he"] as const;

export type WorkerLanguage = (typeof workerLanguages)[number];

export type WorkerNames = Readonly<Record<WorkerLanguage, string>>;

export type Hours = Readonly<{
  weekday: Weekday;
  startMinute: number;
  endMinute: number;
}>;

export type WorkerProfile = Readonly<{
  phone: string;
  image: string;
  bio: string;
}>;

export type Worker = Readonly<{
  id: string;
  name: string;
  names: WorkerNames;
  hours: readonly Hours[];
  phone: string;
  image: string;
  bio: string;
}>;

export type WorkerUpdate = {
  readonly name?: string;
  readonly names?: Partial<WorkerNames>;
  readonly phone?: string;
  readonly image?: string;
  readonly bio?: string;
};

export function assertHours(hours: Hours): Hours {
  if (!weekdaysValue(hours.weekday)) throw new RangeError("Invalid weekday");
  if (
    !Number.isInteger(hours.startMinute) ||
    !Number.isInteger(hours.endMinute) ||
    hours.startMinute < 0 ||
    hours.endMinute > 24 * 60 ||
    hours.startMinute >= hours.endMinute
  ) {
    throw new RangeError("Invalid hours");
  }
  return hours;
}

export function weeklyHours(hours: readonly Hours[]): Hours[] {
  const seen = new Set<number>();
  return hours.map((entry) => {
    const valid = assertHours(entry);
    if (seen.has(valid.weekday)) throw new RangeError("Invalid hours");
    seen.add(valid.weekday);
    return valid;
  });
}

export function workerName(name: string): string {
  if (!name) throw new RangeError("Invalid worker");
  return name;
}

export function workerNames(
  name: string,
  names?: Partial<WorkerNames>,
): WorkerNames {
  const en = workerName(names?.en ?? name);
  const hebrew = names?.he;
  return {
    en,
    he: hebrew ? workerName(hebrew) : "",
  };
}

export function workerPhone(phone: string): string {
  const value = phone.trim();
  if (value.length > 32 || /[^\d+() -]/.test(value)) {
    throw new RangeError("Invalid phone");
  }
  return value;
}

export function workerBio(bio: string): string {
  const value = bio.trim();
  if (value.length > 500) throw new RangeError("Invalid bio");
  return value;
}

export function workerImage(image: string): string {
  const value = image.trim();
  if (!value) return "";
  if (value.length > 280_000) throw new RangeError("Invalid image");
  if (/^https?:\/\/[^\s]+$/i.test(value) && value.length <= 2048) return value;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)) {
    return value;
  }
  throw new RangeError("Invalid image");
}

export function workerProfile(profile?: Partial<WorkerProfile>): WorkerProfile {
  return {
    phone: workerPhone(profile?.phone ?? ""),
    image: workerImage(profile?.image ?? ""),
    bio: workerBio(profile?.bio ?? ""),
  };
}

export function namedWorker(
  id: string,
  name: string,
  hours: readonly Hours[],
  names?: Partial<WorkerNames>,
  profile?: Partial<WorkerProfile>,
): Worker {
  if (!id) throw new RangeError("Invalid worker");
  const resolved = workerNames(name, names);
  return {
    id,
    name: resolved.en,
    names: resolved,
    hours: weeklyHours(hours),
    ...workerProfile(profile),
  };
}

export function localizedWorkerName(
  worker: Pick<Worker, "name" | "names">,
  language: string,
): string {
  if (language === "he") {
    const hebrew = worker.names?.he?.trim();
    if (hebrew) return hebrew;
  }
  const english = worker.names?.en?.trim();
  return english || worker.name;
}

export function applyWorkerUpdate(
  current: Worker,
  update: WorkerUpdate,
): Worker {
  const en = update.names?.en ?? update.name ?? current.name;
  const he =
    update.names?.he !== undefined ? update.names.he : current.names.he;
  return namedWorker(current.id, en, current.hours, { en, he }, {
    phone: update.phone !== undefined ? update.phone : current.phone,
    image: update.image !== undefined ? update.image : current.image,
    bio: update.bio !== undefined ? update.bio : current.bio,
  });
}

function weekdaysValue(value: number): value is Weekday {
  return value >= 1 && value <= 7;
}
