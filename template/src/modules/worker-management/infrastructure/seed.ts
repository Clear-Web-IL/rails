import { namedWorker, type Hours } from "@/src/modules/worker-management/entities/hours";

const tueToSat = (startHour: number, endHour: number): Hours[] =>
  ([2, 3, 4, 5, 6] as const).map((weekday) => ({
    weekday,
    startMinute: startHour * 60,
    endMinute: endHour * 60,
  }));

export const seededWorkers = [
  namedWorker("noa", "Noa", tueToSat(9, 17), { he: "נועה" }),
  namedWorker("omar", "Omar", tueToSat(11, 19), { he: "עומר" }),
];

export const seededAssignments: Readonly<Record<string, readonly string[]>> = {
  "noa-staff": ["noa"],
  "omar-staff": ["omar"],
};
