import { ESLint } from "eslint";
import { existsSync, readFileSync } from "node:fs";
import { it, expect } from "vitest";

const lint = new ESLint();
const lintSource = async (filePath: string, source: string) => {
  const [report] = await lint.lintText(source, { filePath });
  return report;
};

const appointment = existsSync("src/modules/appointment-management");
const authentication = existsSync("src/modules/authentication");
const workers = existsSync("src/modules/worker-management");
const customers = existsSync("src/modules/customer-management");

it.each(
  [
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
      "app/probe.ts",
      "@/src/modules/appointment-management/application/use-cases/book-appointment.use-case",
    ],
    [
      "src/modules/appointment-management/application/use-cases/probe.ts",
      "@/src/modules/worker-management/infrastructure/memory-worker.repository",
    ],
    [
      "src/modules/authentication/entities/probe.ts",
      "@/src/modules/worker-management/public",
    ],
    [
      "src/modules/authentication/entities/probe.ts",
      "../../worker-management/public",
    ],
    [
      "src/modules/appointment-management/application/use-cases/probe.ts",
      "../../../worker-management/infrastructure/memory-worker.repository",
    ],
  ].filter(([filePath, path]) => {
    if (filePath.includes("appointment-management") && !appointment) return false;
    if (path.includes("appointment-management") && !appointment) return false;
    if (filePath.includes("authentication") && !authentication) return false;
    if (path.includes("worker-management") && !workers) return false;
    return true;
  }),
)("rejects an invalid dependency in %s", async (filePath, path) => {
  const report = await lintSource(filePath, 'import "' + path + '";');
  expect(
    report.messages.some((m) =>
      ["boundaries/element-types", "rails/module-imports"].includes(
        m.ruleId ?? "",
      ),
    ),
  ).toBe(true);
});

it.skipIf(!appointment || !workers)(
  "rejects a private cross-module type import",
  async () => {
    const report = await lintSource(
      "src/modules/appointment-management/application/use-cases/probe.ts",
      'import type { Worker } from "../../../worker-management/entities/hours";',
    );
    expect(report.errorCount).toBeGreaterThan(0);
  },
);

it.skipIf(!appointment || !workers)(
  "rejects a private cross-module alias import",
  async () => {
    const report = await lintSource(
      "src/modules/appointment-management/application/use-cases/probe.ts",
      'import type { Worker } from "@/src/modules/worker-management/entities/hours";',
    );
    expect(
      report.messages.some((m) =>
        ["boundaries/element-types", "rails/module-imports"].includes(
          m.ruleId ?? "",
        ),
      ),
    ).toBe(true);
  },
);

it.skipIf(!appointment || !workers)(
  "rejects a literal dynamic private cross-module import",
  async () => {
    const report = await lintSource(
      "src/modules/appointment-management/application/use-cases/probe.ts",
      'await import("../../../worker-management/infrastructure/memory-worker.repository");',
    );
    expect(report.errorCount).toBeGreaterThan(0);
  },
);

it.skipIf(!customers || !authentication)(
  "rejects a private authentication import from customer management",
  async () => {
    const report = await lintSource(
      "src/modules/customer-management/application/use-cases/probe.ts",
      'import { MemoryIdentity } from "../../../authentication/infrastructure/memory-identity.repository";',
    );
    expect(report.errorCount).toBeGreaterThan(0);
  },
);

it.skipIf(!customers || !appointment)(
  "rejects a private appointment import from customer management",
  async () => {
    const report = await lintSource(
      "src/modules/customer-management/application/use-cases/probe.ts",
      'import type { Appointment } from "../../../appointment-management/entities/appointment";',
    );
    expect(report.errorCount).toBeGreaterThan(0);
  },
);

it.skipIf(!authentication || !workers)(
  "rejects a re-export of another module private file",
  async () => {
    const report = await lintSource(
      "src/modules/authentication/public.ts",
      'export { namedWorker } from "../worker-management/entities/hours";',
    );
    expect(report.errorCount).toBeGreaterThan(0);
  },
);

it.each(
  [
    [
      appointment
        ? "src/modules/appointment-management/interface-adapters/probe.ts"
        : "src/modules/authentication/interface-adapters/probe.ts",
      'import "next/server";',
      "no-restricted-imports",
      "Keep Next.js and React out of controllers and core layers",
    ],
    [
      appointment
        ? "src/modules/appointment-management/application/use-cases/probe.ts"
        : "src/modules/authentication/application/use-cases/probe.ts",
      'await import("next/server");',
      "no-restricted-syntax",
      "Keep Next.js and React out of controllers and core layers",
    ],
    [
      appointment
        ? "src/modules/appointment-management/interface-adapters/probe.ts"
        : "src/modules/authentication/interface-adapters/probe.ts",
      'await import("next/server");',
      "no-restricted-syntax",
      "Keep Next.js and React out of controllers and core layers",
    ],
    [
      appointment
        ? "src/modules/appointment-management/entities/probe.ts"
        : "src/modules/authentication/entities/probe.ts",
      "export const probe = (request: Request) => request;",
      "no-restricted-syntax",
      "Keep HTTP Request and Response out of domain and application code.",
    ],
    [
      appointment
        ? "src/modules/appointment-management/application/use-cases/probe.ts"
        : "src/modules/authentication/application/use-cases/probe.ts",
      "export const probe = () => Response.json({});",
      "no-restricted-syntax",
      "Keep HTTP Request and Response out of domain and application code.",
    ],
    [
      appointment
        ? "src/modules/appointment-management/application/use-cases/probe.ts"
        : "src/modules/authentication/application/use-cases/probe.ts",
      "export const probe = globalThis.Request;",
      "no-restricted-syntax",
      "Keep HTTP Request and Response out of domain and application code.",
    ],
  ].filter(([filePath]) =>
    filePath.includes("authentication") ? authentication : appointment,
  ),
)("rejects %s", async (filePath, source, ruleId, message) => {
  const report = await lintSource(filePath, source);
  expect(report.messages.map((m) => m.ruleId)).toContain(ruleId);
  if (message) {
    expect(report.messages.map((m) => m.message).join("\n")).toContain(message);
  }
});

it.each(
  [
    [
      "src/frontend/components/layout/probe.tsx",
      "@/frontend/features/appointment-management/views/BookingView",
    ],
    [
      "src/frontend/features/appointment-management/hooks/probe.ts",
      "@/frontend/features/service-management/api/services.api",
    ],
    [
      "src/frontend/features/customer-management/views/probe.tsx",
      "@/frontend/features/appointment-management/public",
    ],
    [
      "src/frontend/website/views/probe.tsx",
      "@/src/composition/container",
    ],
    [
      "src/modules/appointment-management/entities/probe.ts",
      "@/frontend/features/appointment-management/public",
    ],
    [
      "app/(site)/about/page.tsx",
      "@/frontend/features/appointment-management/views/BookingView",
    ],
  ].filter(([filePath, path]) => {
    if (filePath.includes("appointment-management") && !appointment) return false;
    if (path.includes("appointment-management") && !appointment) return false;
    if (filePath.includes("customer-management") && !customers) return false;
    if (filePath.includes("service-management") && !existsSync("src/modules/service-management")) {
      return false;
    }
    if (path.includes("service-management") && !existsSync("src/modules/service-management")) {
      return false;
    }
    return existsSync("src/frontend");
  }),
)("rejects an invalid frontend dependency in %s", async (filePath, path) => {
  const report = await lintSource(filePath, 'import "' + path + '";');
  expect(report.errorCount).toBeGreaterThan(0);
});

it.each(
  [
    "app/api/session/route.ts",
    "app/api/appointments/route.ts",
    "app/api/appointments/[id]/route.ts",
    "app/api/appointments/[id]/cancel/route.ts",
    "app/api/availability/route.ts",
    "app/api/services/route.ts",
    "app/api/services/[id]/route.ts",
    "app/api/workers/route.ts",
    "app/api/workers/[id]/route.ts",
    "app/api/workers/[id]/hours/route.ts",
    "app/api/schedules/[workerId]/appointments/route.ts",
    "app/api/settings/route.ts",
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
    "app/api/customers/route.ts",
    "app/api/customers/me/route.ts",
    "app/api/customers/[id]/route.ts",
    "src/modules/customer-management/interface-adapters/get-profile.controller.ts",
    "src/modules/customer-management/application/use-cases/get-profile.use-case.ts",
    "src/modules/customer-management/entities/profile.ts",
    "src/modules/customer-management/entities/access.ts",
    "src/modules/customer-management/infrastructure/postgres-customer.repository.ts",
  ].filter((filePath) => existsSync(filePath)),
)("allows the shipped %s", async (filePath) => {
  const report = await lintSource(filePath, readFileSync(filePath, "utf8"));
  expect(report.errorCount).toBe(0);
});
