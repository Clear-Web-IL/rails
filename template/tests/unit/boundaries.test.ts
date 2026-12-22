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
    "src/modules/appointment-management/application/use-cases/probe.ts",
    "../../infrastructure/memory-appointments.repository",
  ],
  [
    "src/modules/appointment-management/entities/probe.ts",
    "../application/repositories/appointments.repository.interface",
  ],
  [
    "app/probe.ts",
    "../src/modules/appointment-management/application/use-cases/book-appointment.use-case",
  ],
  [
    "src/modules/authentication/entities/probe.ts",
    "../../worker-management/public",
  ],
  [
    "src/modules/appointment-management/application/use-cases/probe.ts",
    "../../../worker-management/infrastructure/memory-worker.repository",
  ],
])("rejects an invalid dependency in %s", async (filePath, path) => {
  const report = await lintSource(filePath, 'import "' + path + '";');
  expect(
    report.messages.some((m) =>
      ["boundaries/element-types", "rails/module-imports"].includes(
        m.ruleId ?? "",
      ),
    ),
  ).toBe(true);
});

it("rejects a private cross-module type import", async () => {
  const report = await lintSource(
    "src/modules/appointment-management/application/use-cases/probe.ts",
    'import type { Worker } from "../../../worker-management/entities/hours";',
  );
  expect(report.errorCount).toBeGreaterThan(0);
});

it("rejects a literal dynamic private cross-module import", async () => {
  const report = await lintSource(
    "src/modules/appointment-management/application/use-cases/probe.ts",
    'await import("../../../worker-management/infrastructure/memory-worker.repository");',
  );
  expect(report.errorCount).toBeGreaterThan(0);
});

it("rejects a re-export of another module private file", async () => {
  const report = await lintSource(
    "src/modules/authentication/public.ts",
    'export { namedWorker } from "../worker-management/entities/hours";',
  );
  expect(report.errorCount).toBeGreaterThan(0);
});

it.each([
  [
    "src/modules/appointment-management/interface-adapters/probe.ts",
    'import "next/server";',
    "no-restricted-imports",
    "Keep Next.js and React out of controllers and core layers",
  ],
  [
    "src/modules/appointment-management/application/use-cases/probe.ts",
    'await import("next/server");',
    "no-restricted-syntax",
    "Keep Next.js and React out of controllers and core layers",
  ],
  [
    "src/modules/appointment-management/interface-adapters/probe.ts",
    'await import("next/server");',
    "no-restricted-syntax",
    "Keep Next.js and React out of controllers and core layers",
  ],
  [
    "src/modules/appointment-management/entities/probe.ts",
    "export const probe = (request: Request) => request;",
    "no-restricted-syntax",
    "Keep HTTP Request and Response out of domain and application code.",
  ],
  [
    "src/modules/appointment-management/application/use-cases/probe.ts",
    "export const probe = () => Response.json({});",
    "no-restricted-syntax",
    "Keep HTTP Request and Response out of domain and application code.",
  ],
  [
    "src/modules/appointment-management/application/use-cases/probe.ts",
    "export const probe = globalThis.Request;",
    "no-restricted-syntax",
    "Keep HTTP Request and Response out of domain and application code.",
  ],
])(
  "rejects %s",
  async (filePath, source, ruleId, message) => {
    const report = await lintSource(filePath, source);
    expect(report.messages.map((m) => m.ruleId)).toContain(ruleId);
    if (message) {
      expect(report.messages.map((m) => m.message).join("\n")).toContain(message);
    }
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
  "src/modules/appointment-management/interface-adapters/book-appointment.controller.ts",
  "src/modules/appointment-management/interface-adapters/list-availability.controller.ts",
  "src/modules/appointment-management/interface-adapters/cancel-appointment.controller.ts",
  "src/modules/appointment-management/interface-adapters/reschedule-appointment.controller.ts",
  "src/modules/authentication/interface-adapters/identify-caller.controller.ts",
  "src/modules/appointment-management/application/use-cases/book-appointment.use-case.ts",
  "src/modules/appointment-management/application/use-cases/list-availability.use-case.ts",
  "src/modules/appointment-management/application/use-cases/cancel-appointment.use-case.ts",
  "src/modules/appointment-management/application/use-cases/reschedule-appointment.use-case.ts",
  "src/modules/authentication/application/use-cases/identify-caller.use-case.ts",
  "src/modules/appointment-management/entities/appointment.ts",
  "src/modules/appointment-management/entities/access.ts",
  "src/modules/appointment-management/entities/lifecycle.ts",
  "src/modules/appointment-management/entities/calendar.ts",
  "src/modules/worker-management/entities/hours.ts",
  "src/modules/service-management/entities/service.ts",
  "src/composition/db/connection.ts",
  "src/modules/appointment-management/infrastructure/postgres-appointments.repository.ts",
  "src/modules/service-management/infrastructure/postgres-service.repository.ts",
  "src/modules/authentication/infrastructure/postgres-identity.repository.ts",
])("allows the shipped %s", async (filePath) => {
  const report = await lintSource(filePath, readFileSync(filePath, "utf8"));
  expect(report.errorCount).toBe(0);
});
