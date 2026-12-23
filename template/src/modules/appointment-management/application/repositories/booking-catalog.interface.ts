import type { Hours } from "@/src/modules/worker-management/public";

export type BookableService = Readonly<{
  id: string;
  durationMinutes: number;
}>;

export type BookableWorker = Readonly<{
  id: string;
  hours: readonly Hours[];
}>;

export interface BookingCatalog {
  timeZone(): Promise<string>;
  getService(id: string): Promise<BookableService | null>;
  getWorker(id: string): Promise<BookableWorker | null>;
  listWorkers(): Promise<readonly BookableWorker[]>;
}
