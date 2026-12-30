import type { IClockService } from "@/src/application/services/clock.service.interface";

export class ClockService implements IClockService {
  now(): number {
    return Date.now();
  }
}
