import { ESLint } from "eslint";
import { readFileSync } from "node:fs";
import { it, expect } from "vitest";

const lint = new ESLint();
const lintSource = async (filePath: string, source: string) => {
  const [report] = await lint.lintText(source, { filePath });
  return report;
};

it.each([
  [
    "src/application/use-cases/probe.ts",
    "../../infrastructure/repositories/appointments.repository",
  ],
  [
    "src/entities/probe.ts",
    "../application/repositories/appointments.repository.interface",
  ],
  [
    "app/probe.ts",
    "../src/application/use-cases/appointments/book-appointment.use-case",
  ],
])("rejects an invalid dependency in %s", async (filePath, path) => {
  const report = await lintSource(filePath, 'import "' + path + '";');
  expect(report.messages.map((m) => m.ruleId)).toContain(
    "boundaries/element-types",
  );
});

it.each([
  [
    "src/interface-adapters/controllers/appointments/probe.ts",
    'import "next/server";',
    "no-restricted-imports",
    "Keep Next.js and React out of controllers and core layers",
  ],
  [
    "src/application/use-cases/appointments/probe.ts",
    'await import("next/server");',
    "no-restricted-syntax",
    "Keep Next.js and React out of controllers and core layers",
  ],
  [
    "src/interface-adapters/controllers/appointments/probe.ts",
    'await import("next/server");',
    "no-restricted-syntax",
    "Keep Next.js and React out of controllers and core layers",
  ],
  [
    "src/entities/models/probe.ts",
    "export const probe = (request: Request) => request;",
    "no-restricted-syntax",
    "Keep HTTP Request and Response out of domain and application code.",
  ],
  [
    "src/application/use-cases/appointments/probe.ts",
    "export const probe = () => Response.json({});",
    "no-restricted-syntax",
    "Keep HTTP Request and Response out of domain and application code.",
  ],
  [
    "src/application/use-cases/appointments/probe.ts",
    "export const probe = globalThis.Request;",
    "no-restricted-syntax",
    "Keep HTTP Request and Response out of domain and application code.",
  ],
])(
  "rejects %s",
  async (filePath, source, ruleId, message) => {
    const report = await lintSource(filePath, source);
    expect(report.messages.map((m) => m.ruleId)).toContain(ruleId);
    expect(report.messages.map((m) => m.message).join("\n")).toContain(message);
  },
);

it.each([
  "app/api/session/route.ts",
  "app/api/appointments/route.ts",
  "app/api/appointments/[id]/route.ts",
  "app/api/appointments/[id]/cancel/route.ts",
  "app/api/availability/route.ts",
  "app/api/services/route.ts",
  "app/api/services/[id]/route.ts",
  "app/api/workers/route.ts",
  "app/api/workers/[id]/hours/route.ts",
  "app/api/schedules/[workerId]/appointments/route.ts",
  "src/interface-adapters/controllers/appointments/book-appointment.controller.ts",
  "src/interface-adapters/controllers/appointments/list-availability.controller.ts",
  "src/interface-adapters/controllers/appointments/cancel-appointment.controller.ts",
  "src/interface-adapters/controllers/appointments/reschedule-appointment.controller.ts",
  "src/interface-adapters/controllers/identity/identify-caller.controller.ts",
  "src/application/use-cases/appointments/book-appointment.use-case.ts",
  "src/application/use-cases/appointments/list-availability.use-case.ts",
  "src/application/use-cases/appointments/cancel-appointment.use-case.ts",
  "src/application/use-cases/appointments/reschedule-appointment.use-case.ts",
  "src/application/use-cases/identity/identify-caller.use-case.ts",
  "src/entities/models/appointment.ts",
  "src/entities/models/access.ts",
  "src/entities/models/lifecycle.ts",
  "src/entities/models/schedule.ts",
  "src/entities/models/service.ts",
  "src/infrastructure/db/connection.ts",
  "src/infrastructure/repositories/postgres-appointments.repository.ts",
  "src/infrastructure/repositories/postgres-catalog.repository.ts",
  "src/infrastructure/repositories/postgres-identity.repository.ts",
])("allows the shipped %s", async (filePath) => {
  const report = await lintSource(filePath, readFileSync(filePath, "utf8"));
  expect(report.errorCount).toBe(0);
});
