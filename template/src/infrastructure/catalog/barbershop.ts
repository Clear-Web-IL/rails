import { namedService } from "../../entities/models/service";
import { namedWorker, type Hours } from "../../entities/models/schedule";

const tueToSat = (startHour: number, endHour: number): Hours[] =>
  ([2, 3, 4, 5, 6] as const).map((weekday) => ({
    weekday,
    startMinute: startHour * 60,
    endMinute: endHour * 60,
  }));

export const barbershop = {
  timeZone: "Asia/Jerusalem",
  services: [
    namedService("cut", "Cut", 30),
    namedService("style", "Cut and style", 45),
  ],
  workers: [
    namedWorker("noa", "Noa", tueToSat(9, 17)),
    namedWorker("omar", "Omar", tueToSat(11, 19)),
  ],
};
