import type { IClockService } from "@/src/application/services/clock.service.interface";

export class ClockServiceMock implements IClockService {
  constructor(private readonly current = Date.parse("2027-01-05T10:00:00.000Z")) {}

  now(): number {
    return this.current;
  }
}
