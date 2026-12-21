import { namedService } from "../../entities/models/service";
import { namedWorker, type Hours } from "../../entities/models/schedule";
import type { Principal } from "../../entities/models/principal";

const tueToSat = (startHour: number, endHour: number): Hours[] =>
  ([2, 3, 4, 5, 6] as const).map((weekday) => ({
    weekday,
    startMinute: startHour * 60,
    endMinute: endHour * 60,
  }));

export const localTokens = {
  dana: "local-dana",
  yael: "local-yael",
  noa: "local-noa",
  omar: "local-omar",
  admin: "local-admin",
} as const;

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
  identities: [
    {
      token: localTokens.dana,
      principal: { id: "dana", role: "customer", workerIds: [] } satisfies Principal,
    },
    {
      token: localTokens.yael,
      principal: { id: "yael", role: "customer", workerIds: [] } satisfies Principal,
    },
    {
      token: localTokens.noa,
      principal: {
        id: "noa-staff",
        role: "worker",
        workerIds: ["noa"],
      } satisfies Principal,
    },
    {
      token: localTokens.omar,
      principal: {
        id: "omar-staff",
        role: "worker",
        workerIds: ["omar"],
      } satisfies Principal,
    },
    {
      token: localTokens.admin,
      principal: {
        id: "admin",
        role: "administrator",
        workerIds: [],
      } satisfies Principal,
    },
  ],
};
