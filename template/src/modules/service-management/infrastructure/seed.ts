import { namedService } from "@/src/modules/service-management/entities/service";

export const seededServices = [
  namedService("cut", "Cut", 30, { he: "תספורת" }),
  namedService("style", "Cut and style", 45, { he: "תספורת ועיצוב" }),
];
