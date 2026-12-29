import { accountSchema, type Account } from "@/src/entities/models/account";
import { serviceSchema, type Service } from "@/src/entities/models/service";
import { workerSchema, type Worker } from "@/src/entities/models/worker";

const tueToSat = (startHour: number, endHour: number) =>
  [2, 3, 4, 5, 6].map((weekday) => ({
    weekday: weekday as 2 | 3 | 4 | 5 | 6,
    startMinute: startHour * 60,
    endMinute: endHour * 60,
  }));

export const seededServices: Service[] = [
  serviceSchema.parse({
    id: "cut",
    names: { en: "Cut", he: "תספורת" },
    durationMinutes: 30,
    price: 80,
    image: "",
    description: "",
  }),
  serviceSchema.parse({
    id: "style",
    names: { en: "Cut and style", he: "תספורת ועיצוב" },
    durationMinutes: 45,
    price: 120,
    image: "",
    description: "",
  }),
];

export const seededWorkers: Worker[] = [
  workerSchema.parse({
    id: "noa",
    accountId: "account-noa",
    serviceIds: ["cut", "style"],
    names: { en: "Noa", he: "נועה" },
    hours: tueToSat(9, 17),
    phone: "",
    image: "",
    bio: "",
  }),
  workerSchema.parse({
    id: "omar",
    accountId: "account-omar",
    serviceIds: ["cut"],
    names: { en: "Omar", he: "עומר" },
    hours: tueToSat(11, 19),
    phone: "",
    image: "",
    bio: "",
  }),
];

const seedPasswordHash =
  "964a3ce1bf9be8de2ac79344a3acfc43:5ab7b05916ffd7b4c111641b61b727538f33f1eabc67eac17dd7d1a426000602";

export const seededAccounts: Account[] = [
  accountSchema.parse({
    id: "account-noa",
    email: "noa@example.test",
    phone: "",
    displayName: "Noa",
    passwordHash: seedPasswordHash,
    guest: false,
    roles: ["worker"],
    createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
  }),
  accountSchema.parse({
    id: "account-omar",
    email: "omar@example.test",
    phone: "",
    displayName: "Omar",
    passwordHash: seedPasswordHash,
    guest: false,
    roles: ["worker", "administrator"],
    createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
  }),
];
