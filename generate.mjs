import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { fileURLToPath } from "node:url";
import {
  discoverModules,
  resolveDiscoveredSelection,
} from "./template/src/core/manifest/registry.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const templateRoot = join(root, "template");
const ALL_MODULES = [
  "authentication",
  "customer-management",
  "worker-management",
  "service-management",
  "appointment-management",
];

const skip = new Set([
  ".next",
  "node_modules",
  ".git",
  "next-env.d.ts",
  "coverage",
]);

export const usage =
  "Usage: npx @clearweb/create-rails <project-name> [--modules id,id|none] [--without id] [--profile full-stack|backend] [--database memory|postgres] [--language en] [--time-zone Area/City] [--config file] [--interactive]";

function fail(message) {
  const error = new Error(message);
  error.code = "GENERATE";
  throw error;
}

function parseList(value) {
  if (value === "none" || value === "") return [];
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function parseArgs(argv) {
  const options = {
    name: null,
    modules: null,
    exclude: [],
    profile: null,
    database: null,
    language: null,
    timeZone: null,
    configPath: null,
    interactive: false,
  };
  const rest = [...argv];
  while (rest.length) {
    const token = rest.shift();
    if (token === "--interactive") {
      options.interactive = true;
      continue;
    }
    if (token === "--modules") {
      options.modules = parseList(rest.shift() ?? "");
      continue;
    }
    if (token === "--without") {
      options.exclude.push(...parseList(rest.shift() ?? ""));
      continue;
    }
    if (token === "--profile") {
      options.profile = rest.shift() ?? "";
      continue;
    }
    if (token === "--database") {
      options.database = rest.shift() ?? "";
      continue;
    }
    if (token === "--language") {
      options.language = rest.shift() ?? "";
      continue;
    }
    if (token === "--time-zone") {
      options.timeZone = rest.shift() ?? "";
      continue;
    }
    if (token === "--config") {
      options.configPath = rest.shift() ?? "";
      continue;
    }
    if (token.startsWith("-")) fail("Unknown option: " + token + "\n" + usage);
    if (options.name) fail(usage);
    options.name = token;
  }
  return options;
}

function readConfig(path) {
  if (!path) return {};
  if (!existsSync(path)) fail("Config file not found: " + path);
  return JSON.parse(readFileSync(path, "utf8"));
}

function gitCommit() {
  const result = spawnSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) return null;
  return result.stdout.trim() || null;
}

function generatorMeta() {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  return {
    generatorVersion: pkg.version,
    sourceCommit: gitCommit(),
    published: false,
  };
}

export async function resolvePlan(options) {
  const fileConfig = readConfig(options.configPath);
  let selected =
    options.modules ??
    fileConfig.modules ??
    fileConfig.selected ??
    null;
  let exclude = [
    ...(fileConfig.exclude ?? fileConfig.without ?? []),
    ...options.exclude,
  ];
  let profile = options.profile ?? fileConfig.profile ?? "full-stack";
  let database = options.database ?? fileConfig.database ?? "memory";
  let language = options.language ?? fileConfig.language ?? "en";
  let timeZone = options.timeZone ?? fileConfig.timeZone ?? "Asia/Jerusalem";

  const discovered = discoverModules(join(templateRoot, "src/modules"));
  if (!discovered.ok) {
    fail(discovered.errors.map((entry) => entry.message).join("\n"));
  }

  if (options.interactive) {
    const queued = stdin.isTTY
      ? null
      : readFileSync(0, "utf8").split(/\r?\n/);
    const rl = stdin.isTTY
      ? createInterface({ input: stdin, output: stdout })
      : null;
    const ask = async (prompt) => {
      if (queued) {
        stdout.write(prompt);
        return queued.shift() ?? "";
      }
      return rl.question(prompt);
    };
    try {
      if (selected === null) {
        const answer = await ask(
          "Modules (comma-separated, empty for all, none for core): ",
        );
        selected = answer.trim() === "" ? discovered.order : parseList(answer);
      }
      const profileAnswer = await ask(
        "Profile [full-stack/backend] (" + profile + "): ",
      );
      if (profileAnswer.trim()) profile = profileAnswer.trim();
      const databaseAnswer = await ask(
        "Database [memory/postgres] (" + database + "): ",
      );
      if (databaseAnswer.trim()) database = databaseAnswer.trim();
      const languageAnswer = await ask("Language [en] (" + language + "): ");
      if (languageAnswer.trim()) language = languageAnswer.trim();
      const zoneAnswer = await ask("Time zone (" + timeZone + "): ");
      if (zoneAnswer.trim()) timeZone = zoneAnswer.trim();
    } finally {
      rl?.close();
    }
  }

  if (selected === null) selected = [...discovered.order];
  if (!["full-stack", "backend"].includes(profile)) {
    fail("Unsupported profile: " + profile);
  }
  if (!["memory", "postgres"].includes(database)) {
    fail("Unsupported database adapter: " + database);
  }
  if (language !== "en") fail("Unsupported language: " + language);
  if (!timeZone.includes("/")) fail("Unsupported time zone: " + timeZone);

  const resolved = resolveDiscoveredSelection(
    join(templateRoot, "src/modules"),
    selected,
    exclude,
  );
  if (!resolved.ok) {
    fail(
      resolved.errors
        .map((entry) =>
          entry.path.length
            ? entry.message + " (" + entry.path.join(" -> ") + ")"
            : entry.message,
        )
        .join("\n"),
    );
  }

  const autoAdded = resolved.order.filter((id) => !selected.includes(id));
  const allModules =
    resolved.order.length === ALL_MODULES.length &&
    ALL_MODULES.every((id) => resolved.order.includes(id));
  const fullDefault = profile === "full-stack" && allModules;

  return {
    selected,
    resolved: resolved.order,
    autoAdded,
    exclude,
    profile,
    database,
    language,
    timeZone,
    migrationHistory: allModules ? "legacy" : "fresh",
    fullDefault,
    allModules,
    ...generatorMeta(),
  };
}

function copyEntry(source, destination, entry) {
  cpSync(join(source, entry), join(destination, entry), {
    recursive: true,
    errorOnExist: true,
    force: false,
    filter: (path) =>
      !skip.has(basename(path)) && !basename(path).startsWith(".env"),
  });
}

function writeJson(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
}

function railsConfig(plan) {
  return {
    generatorVersion: plan.generatorVersion,
    sourceCommit: plan.sourceCommit,
    published: false,
    profile: plan.profile,
    database: plan.database,
    language: plan.language,
    timeZone: plan.timeZone,
    selected: plan.selected,
    resolved: plan.resolved,
    migrationHistory: plan.migrationHistory,
  };
}

function has(plan, id) {
  return plan.resolved.includes(id);
}

function prune(path) {
  rmSync(path, { recursive: true, force: true });
}

function writeFreshMigrations(destination, plan) {
  const drizzle = join(destination, "drizzle");
  prune(drizzle);
  mkdirSync(join(drizzle, "meta"), { recursive: true });
  const files = [["0000_core", "0000_core.sql"]];
  if (has(plan, "authentication")) {
    files.push(["0001_authentication", "0001_authentication.sql"]);
  }
  if (has(plan, "customer-management")) {
    files.push(["0005_customer-management", "0005_customer-management.sql"]);
  }
  if (has(plan, "service-management")) {
    files.push(["0002_service-management", "0002_service-management.sql"]);
  }
  if (has(plan, "worker-management")) {
    files.push(["0003_worker-management", "0003_worker-management.sql"]);
  }
  if (has(plan, "appointment-management")) {
    files.push(["0004_appointment-management", "0004_appointment-management.sql"]);
  }
  const entries = files.map(([tag, file], idx) => {
    const sql = readFileSync(join(templateRoot, "drizzle/fresh", file), "utf8")
      .replaceAll("Asia/Jerusalem", plan.timeZone);
    const numbered = String(idx).padStart(4, "0") + "_" + tag.replace(/^\d+_/, "");
    writeFileSync(join(drizzle, numbered + ".sql"), sql);
    return {
      idx,
      version: "7",
      when: 1767225600000 + idx,
      tag: numbered,
      breakpoints: true,
    };
  });
  writeJson(join(drizzle, "meta/_journal.json"), {
    version: "7",
    dialect: "postgresql",
    entries,
  });
}

function pruneApp(destination, plan) {
  const keep = new Set([
    "app/layout.tsx",
    "app/globals.css",
    "app/page.tsx",
    "app/api/errors.ts",
    "app/api/bearer.ts",
  ]);
  if (has(plan, "authentication")) keep.add("app/api/session/route.ts");
  if (has(plan, "customer-management")) {
    keep.add("app/api/customers/route.ts");
    keep.add("app/api/customers/me/route.ts");
    keep.add("app/api/customers/[id]/route.ts");
  }
  if (has(plan, "service-management")) {
    keep.add("app/api/services/route.ts");
    keep.add("app/api/services/[id]/route.ts");
  }
  if (has(plan, "worker-management")) {
    keep.add("app/api/workers/route.ts");
    keep.add("app/api/workers/[id]/hours/route.ts");
  }
  if (has(plan, "appointment-management")) {
    keep.add("app/api/appointments/route.ts");
    keep.add("app/api/appointments/[id]/route.ts");
    keep.add("app/api/appointments/[id]/cancel/route.ts");
    keep.add("app/api/availability/route.ts");
    keep.add("app/api/schedules/[workerId]/appointments/route.ts");
    keep.add("app/api/settings/route.ts");
  }
  if (plan.profile === "full-stack") {
    keep.add("app/ui/types.ts");
    keep.add("app/ui/shell.tsx");
    keep.add("app/ui/format.ts");
    keep.add("app/ui/session.tsx");
    keep.add("app/ui/api.ts");
    if (has(plan, "appointment-management")) {
      keep.add("app/book/page.tsx");
      keep.add("app/appointments/page.tsx");
      keep.add("app/appointments/[id]/page.tsx");
      keep.add("app/schedule/page.tsx");
    }
    if (has(plan, "customer-management")) {
      keep.add("app/profile/page.tsx");
      keep.add("app/customers/page.tsx");
    }
    if (has(plan, "service-management") && has(plan, "worker-management")) {
      keep.add("app/admin/page.tsx");
    }
  }

  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else {
        const relative = path
          .slice(destination.length + 1)
          .replaceAll("\\", "/");
        if (relative.startsWith("app/") && !keep.has(relative)) prune(path);
      }
    }
  };
  walk(join(destination, "app"));

  if (plan.profile !== "full-stack" || !has(plan, "authentication")) {
    writeFileSync(
      join(destination, "app/layout.tsx"),
      `import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Rails application",
  description: "Generated Rails application.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="${plan.language}">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
`,
    );
    writeFileSync(
      join(destination, "app/page.tsx"),
      `export default function HomePage() {
  return <p>Generated ${plan.profile} application.</p>;
}
`,
    );
  } else if (!has(plan, "service-management")) {
    writeFileSync(
      join(destination, "app/ui/session.tsx"),
      `"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, readToken, writeToken } from "./api";
import type { Principal } from "./types";

type SessionState = {
  ready: boolean;
  principal: Principal | null;
  timeZone: string;
  signIn: (token: string) => Promise<Principal>;
  signOut: () => void;
};

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [principal, setPrincipal] = useState<Principal | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = readToken();
        if (!token) return;
        const next = await api<Principal>("/api/session", { token });
        if (!cancelled) setPrincipal(next);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      ready,
      principal,
      timeZone: "Asia/Jerusalem",
      signIn: async (token: string) => {
        const next = await api<Principal>("/api/session", { token });
        writeToken(token);
        setPrincipal(next);
        return next;
      },
      signOut: () => {
        writeToken(null);
        setPrincipal(null);
      },
    }),
    [principal, ready],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("SessionProvider is required.");
  return value;
}
`,
    );
  }

  if (
    plan.profile === "full-stack" &&
    has(plan, "authentication") &&
    !has(plan, "appointment-management")
  ) {
    writeFileSync(
      join(destination, "app/page.tsx"),
      `"use client";

import { FormEvent, useState } from "react";
import { ApiError } from "./ui/api";
import { useSession } from "./ui/session";

export default function SignInPage() {
  const { principal, signIn, signOut } = useSession();
  const [token, setToken] = useState("local-admin");
  const [error, setError] = useState("");

  if (principal) {
    return (
      <p>
        Signed in as {principal.id}.{" "}
        <button type="button" onClick={signOut}>
          Sign out
        </button>
      </p>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await signIn(token);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Sign-in failed");
    }
  };

  return (
    <form onSubmit={submit}>
      <input value={token} onChange={(event) => setToken(event.target.value)} />
      <button type="submit">Sign in</button>
      {error ? <p>{error}</p> : null}
    </form>
  );
}
`,
    );
  }
}

function pruneTests(destination, plan) {
  const keep = new Set([
    "tests/unit/graph.test.ts",
    "tests/unit/registry.test.ts",
    "tests/unit/module-boundaries.test.ts",
    "tests/unit/boundaries.test.ts",
  ]);
  if (has(plan, "authentication")) keep.add("tests/unit/identity.test.ts");
  if (has(plan, "customer-management")) {
    keep.add("tests/unit/customers.test.ts");
    keep.add("tests/integration/customers.test.ts");
    keep.add("tests/db/customers.test.ts");
    if (plan.profile === "full-stack") {
      keep.add("tests/browser/customers.spec.ts");
      keep.add("tests/browser/helpers.ts");
    }
  }
  if (has(plan, "appointment-management")) {
    keep.add("tests/unit/catalog-use-case.test.ts");
    keep.add("tests/unit/admin-use-case.test.ts");
    keep.add("tests/unit/settings.test.ts");
    for (const file of [
      "tests/fakes.ts",
      "tests/repository-contract.ts",
      "tests/unit/schedule.test.ts",
      "tests/unit/lifecycle.test.ts",
      "tests/unit/memory-repository.test.ts",
      "tests/unit/lifecycle-use-case.test.ts",
      "tests/unit/booking.test.ts",
      "tests/unit/access.test.ts",
      "tests/integration/route.test.ts",
      "tests/integration/access.test.ts",
      "tests/db/postgres.test.ts",
    ]) {
      keep.add(file);
    }
    if (plan.profile === "full-stack") {
      keep.add("tests/browser/staff-admin.spec.ts");
      keep.add("tests/browser/lifecycle.spec.ts");
      keep.add("tests/browser/helpers.ts");
      keep.add("tests/browser/booking.spec.ts");
      keep.add("tests/browser/settings.spec.ts");
    }
  }

  const walk = (dir) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else {
        const relative = path
          .slice(destination.length + 1)
          .replaceAll("\\", "/");
        if (!keep.has(relative)) prune(path);
      }
    }
  };
  walk(join(destination, "tests"));
}

function emitComposition(destination, plan) {
  const composition = join(destination, "src/composition");
  const auth = has(plan, "authentication");
  const workers = has(plan, "worker-management");
  const services = has(plan, "service-management");
  const appointments = has(plan, "appointment-management");
  const customers = has(plan, "customer-management");

  writeFileSync(
    join(composition, "db/schema.ts"),
    `import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core";
${auth ? 'export { identities } from "../../modules/authentication/infrastructure/schema";\n' : ""}${
      customers
        ? 'export { customers } from "../../modules/customer-management/infrastructure/schema";\n'
        : ""
    }${
      workers
        ? `export {
  staffAssignments,
  workerHours,
  workers,
} from "../../modules/worker-management/infrastructure/schema";
`
        : ""
    }${services ? 'export { services } from "../../modules/service-management/infrastructure/schema";\n' : ""}${
      appointments
        ? 'export { appointments } from "../../modules/appointment-management/infrastructure/schema";\n'
        : ""
    }
export const business = pgTable("business", {
  id: text("id").primaryKey(),
  timeZone: text("time_zone").notNull(),
  bookingEnabled: boolean("booking_enabled").notNull().default(true),
  cancellationEnabled: boolean("cancellation_enabled").notNull().default(true),
  rescheduleEnabled: boolean("reschedule_enabled").notNull().default(true),
  changeCutoffMinutes: integer("change_cutoff_minutes").notNull().default(120),
  workerMode: text("worker_mode").notNull().default("multiple"),
});
`,
  );

  writeFileSync(
    join(composition, "identify.ts"),
    auth
      ? workers
        ? `import type { IdentifyCaller } from "../modules/authentication/public";
import type { Principal } from "../modules/authentication/public";
import type { AssignmentRepository } from "../modules/worker-management/public";

export const identifyPrincipal =
  (identify: IdentifyCaller, assignments: AssignmentRepository) =>
  async (token: string | null): Promise<Principal> => {
    const identity = await identify(token);
    return {
      id: identity.id,
      role: identity.role,
      workerIds: await assignments.forIdentity(identity.id),
    };
  };

export type IdentifyPrincipal = ReturnType<typeof identifyPrincipal>;
`
        : `import type { IdentifyCaller } from "../modules/authentication/public";
import type { Principal } from "../modules/authentication/public";

export const identifyPrincipal =
  (identify: IdentifyCaller) =>
  async (token: string | null): Promise<Principal> => {
    const identity = await identify(token);
    return { id: identity.id, role: identity.role, workerIds: [] };
  };

export type IdentifyPrincipal = ReturnType<typeof identifyPrincipal>;
`
      : `export type IdentifyPrincipal = (token: string | null) => Promise<never>;
`,
  );

  if (!plan.fullDefault) {
    writeFileSync(
      join(composition, "types.ts"),
      emitTypes({ auth, workers, services, appointments, customers }),
    );
    writeFileSync(
      join(composition, "appointments.module.ts"),
      emitModule({ auth, workers, services, appointments, customers }),
    );
    writeFileSync(
      join(composition, "container.ts"),
      emitContainer({ auth, workers, services, appointments, customers }),
    );
    writeFileSync(
      join(composition, "seed.ts"),
      emitSeed({ auth, workers, services, customers }),
    );
    writeFileSync(
      join(composition, "barbershop.ts"),
      emitBarbershop({
        auth,
        workers,
        services,
        customers,
        timeZone: plan.timeZone,
      }),
    );
    if (!appointments) {
      prune(join(composition, "booking-catalog.ts"));
      prune(join(composition, "update-settings.ts"));
    }
  }
}

function emitTypes(flags) {
  return `import type { BusinessConfig } from "../core/config";
${
    flags.auth
      ? 'import type { IdentityRepository } from "../modules/authentication/public";\nimport type { IdentifyCaller } from "../modules/authentication/public";\nimport type { IdentifyPrincipal } from "./identify";\n'
      : ""
  }${
    flags.customers
      ? `import type { CustomerRepository } from "../modules/customer-management/public";
import type { GetOwnProfile, GetProfile } from "../modules/customer-management/application/use-cases/get-profile.use-case";
import type { ListProfiles } from "../modules/customer-management/application/use-cases/list-profiles.use-case";
import type { UpdateProfile } from "../modules/customer-management/application/use-cases/update-profile.use-case";
import type { getOwnProfileController, getProfileController } from "../modules/customer-management/interface-adapters/get-profile.controller";
import type { listProfilesController } from "../modules/customer-management/interface-adapters/list-profiles.controller";
import type { updateProfileController } from "../modules/customer-management/interface-adapters/update-profile.controller";
`
      : ""
  }${
    flags.appointments
      ? `import type { AppointmentsRepository } from "../modules/appointment-management/public";
import type { BookingCatalog } from "../modules/appointment-management/public";
import type { BookAppointment } from "../modules/appointment-management/application/use-cases/book-appointment.use-case";
import type { CancelAppointment, Clock } from "../modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import type { GetAppointment } from "../modules/appointment-management/application/use-cases/get-appointment.use-case";
import type { ListAppointments } from "../modules/appointment-management/application/use-cases/list-appointments.use-case";
import type { ListAvailability } from "../modules/appointment-management/application/use-cases/list-availability.use-case";
import type { ListSchedule } from "../modules/appointment-management/application/use-cases/list-schedule.use-case";
import type { RescheduleAppointment } from "../modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import type { bookAppointmentController } from "../modules/appointment-management/interface-adapters/book-appointment.controller";
import type { cancelAppointmentController } from "../modules/appointment-management/interface-adapters/cancel-appointment.controller";
import type { getAppointmentController } from "../modules/appointment-management/interface-adapters/get-appointment.controller";
import type { listAppointmentsController } from "../modules/appointment-management/interface-adapters/list-appointments.controller";
import type { listAvailabilityController } from "../modules/appointment-management/interface-adapters/list-availability.controller";
import type { listScheduleController } from "../modules/appointment-management/interface-adapters/list-schedule.controller";
import type { rescheduleAppointmentController } from "../modules/appointment-management/interface-adapters/reschedule-appointment.controller";
import type { UpdateSettings } from "./update-settings";
import type { CapabilitySettings } from "../core/config";
`
      : ""
  }${
    flags.services
      ? `import type { ServiceRepository } from "../modules/service-management/public";
import type { ListServices } from "../modules/service-management/application/use-cases/list-services.use-case";
import type { UpdateService } from "../modules/service-management/application/use-cases/update-service.use-case";
import type { listServicesController } from "../modules/service-management/interface-adapters/list-services.controller";
import type { updateServiceController } from "../modules/service-management/interface-adapters/update-service.controller";
`
      : ""
  }${
    flags.workers
      ? `import type { AssignmentRepository, WorkerRepository } from "../modules/worker-management/public";
import type { ListWorkers } from "../modules/worker-management/application/use-cases/list-workers.use-case";
import type { ReplaceWorkerHours } from "../modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import type { listWorkersController } from "../modules/worker-management/interface-adapters/list-workers.controller";
import type { replaceWorkerHoursController } from "../modules/worker-management/interface-adapters/replace-worker-hours.controller";
`
      : ""
  }
export type Registry = {
  config: BusinessConfig;
  clock: ${flags.appointments ? "Clock" : "() => number"};
${
    flags.auth
      ? "  identity: IdentityRepository;\n  identifyIdentity: IdentifyCaller;\n  identify: IdentifyPrincipal;\n  identifyController: IdentifyPrincipal;\n"
      : ""
  }${
    flags.customers
      ? "  customers: CustomerRepository;\n  getOwnProfile: GetOwnProfile;\n  getProfile: GetProfile;\n  listProfiles: ListProfiles;\n  updateProfile: UpdateProfile;\n  getOwnProfileController: ReturnType<typeof getOwnProfileController>;\n  getProfileController: ReturnType<typeof getProfileController>;\n  listProfilesController: ReturnType<typeof listProfilesController>;\n  updateProfileController: ReturnType<typeof updateProfileController>;\n"
      : ""
  }${
    flags.services
      ? "  services: ServiceRepository;\n  listServices: ListServices;\n  updateService: UpdateService;\n  listServicesController: ReturnType<typeof listServicesController>;\n  updateServiceController: ReturnType<typeof updateServiceController>;\n"
      : ""
  }${
    flags.workers
      ? "  workers: WorkerRepository;\n  assignments: AssignmentRepository;\n  listWorkers: ListWorkers;\n  replaceWorkerHours: ReplaceWorkerHours;\n  listWorkersController: ReturnType<typeof listWorkersController>;\n  replaceWorkerHoursController: ReturnType<typeof replaceWorkerHoursController>;\n"
      : ""
  }${
    flags.appointments
      ? "  repository: AppointmentsRepository;\n  catalog: BookingCatalog;\n  book: BookAppointment;\n  availability: ListAvailability;\n  cancel: CancelAppointment;\n  reschedule: RescheduleAppointment;\n  getAppointment: GetAppointment;\n  listAppointments: ListAppointments;\n  listSchedule: ListSchedule;\n  controller: ReturnType<typeof bookAppointmentController>;\n  availabilityController: ReturnType<typeof listAvailabilityController>;\n  cancelController: ReturnType<typeof cancelAppointmentController>;\n  rescheduleController: ReturnType<typeof rescheduleAppointmentController>;\n  getAppointmentController: ReturnType<typeof getAppointmentController>;\n  listAppointmentsController: ReturnType<typeof listAppointmentsController>;\n  listScheduleController: ReturnType<typeof listScheduleController>;\n  updateSettings: UpdateSettings;\n  readSettings: () => Promise<CapabilitySettings>;\n"
      : ""
  }};
`;
}

function emitModule(flags) {
  return `import { createModule } from "@evyweb/ioctopus";
${flags.appointments ? `import { bookAppointment } from "../modules/appointment-management/application/use-cases/book-appointment.use-case";
import { cancelAppointment } from "../modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import { getAppointment } from "../modules/appointment-management/application/use-cases/get-appointment.use-case";
import { listAppointments } from "../modules/appointment-management/application/use-cases/list-appointments.use-case";
import { listAvailability } from "../modules/appointment-management/application/use-cases/list-availability.use-case";
import { listSchedule } from "../modules/appointment-management/application/use-cases/list-schedule.use-case";
import { rescheduleAppointment } from "../modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import { bookAppointmentController } from "../modules/appointment-management/interface-adapters/book-appointment.controller";
import { cancelAppointmentController } from "../modules/appointment-management/interface-adapters/cancel-appointment.controller";
import { getAppointmentController } from "../modules/appointment-management/interface-adapters/get-appointment.controller";
import { listAppointmentsController } from "../modules/appointment-management/interface-adapters/list-appointments.controller";
import { listAvailabilityController } from "../modules/appointment-management/interface-adapters/list-availability.controller";
import { listScheduleController } from "../modules/appointment-management/interface-adapters/list-schedule.controller";
import { rescheduleAppointmentController } from "../modules/appointment-management/interface-adapters/reschedule-appointment.controller";
` : ""}${flags.services ? `import { listServices } from "../modules/service-management/application/use-cases/list-services.use-case";
import { updateService } from "../modules/service-management/application/use-cases/update-service.use-case";
import { listServicesController } from "../modules/service-management/interface-adapters/list-services.controller";
import { updateServiceController } from "../modules/service-management/interface-adapters/update-service.controller";
` : ""}${flags.workers ? `import { listWorkers } from "../modules/worker-management/application/use-cases/list-workers.use-case";
import { replaceWorkerHours } from "../modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import { listWorkersController } from "../modules/worker-management/interface-adapters/list-workers.controller";
import { replaceWorkerHoursController } from "../modules/worker-management/interface-adapters/replace-worker-hours.controller";
` : ""}${flags.auth ? `import { identifyCaller } from "../modules/authentication/application/use-cases/identify-caller.use-case";
import { identifyPrincipal } from "./identify";
` : ""}${flags.appointments ? `import { updateSettings } from "./update-settings";
` : ""}${flags.customers ? `import { getOwnProfile, getProfile } from "../modules/customer-management/application/use-cases/get-profile.use-case";
import { listProfiles } from "../modules/customer-management/application/use-cases/list-profiles.use-case";
import { updateProfile } from "../modules/customer-management/application/use-cases/update-profile.use-case";
import { getOwnProfileController, getProfileController } from "../modules/customer-management/interface-adapters/get-profile.controller";
import { listProfilesController } from "../modules/customer-management/interface-adapters/list-profiles.controller";
import { updateProfileController } from "../modules/customer-management/interface-adapters/update-profile.controller";
` : ""}import type { Registry } from "./types";

export function appointmentsModule(adapters: Partial<Registry> & Pick<Registry, "config" | "clock">) {
  const module = createModule<Registry>();
  module.bind("config").toValue(adapters.config);
  module.bind("clock").toValue(adapters.clock);
${flags.auth ? `  module.bind("identity").toValue(adapters.identity!);
  module.bind("identifyIdentity").toHigherOrderFunction(identifyCaller, ["identity"]);
  module.bind("identify").toHigherOrderFunction(identifyPrincipal, [${flags.workers ? '"identifyIdentity", "assignments"' : '"identifyIdentity"'}]);
  module.bind("identifyController").toHigherOrderFunction((identify: Registry["identify"]) => identify, ["identify"]);
` : ""}${flags.customers ? `  module.bind("customers").toValue(adapters.customers!);
  module.bind("getOwnProfile").toHigherOrderFunction(getOwnProfile, ["customers"]);
  module.bind("getProfile").toHigherOrderFunction(getProfile, ["customers"]);
  module.bind("listProfiles").toHigherOrderFunction(listProfiles, ["customers"]);
  module.bind("updateProfile").toHigherOrderFunction(updateProfile, ["customers"]);
  module.bind("getOwnProfileController").toHigherOrderFunction(getOwnProfileController, ["getOwnProfile"]);
  module.bind("getProfileController").toHigherOrderFunction(getProfileController, ["getProfile"]);
  module.bind("listProfilesController").toHigherOrderFunction(listProfilesController, ["listProfiles"]);
  module.bind("updateProfileController").toHigherOrderFunction(updateProfileController, ["updateProfile"]);
` : ""}${flags.services ? `  module.bind("services").toValue(adapters.services!);
  module.bind("listServices").toHigherOrderFunction(listServices, ["services", "config"]);
  module.bind("updateService").toHigherOrderFunction(updateService, ["services"]);
  module.bind("listServicesController").toHigherOrderFunction(listServicesController, ["listServices"]);
  module.bind("updateServiceController").toHigherOrderFunction(updateServiceController, ["updateService"]);
` : ""}${flags.workers ? `  module.bind("workers").toValue(adapters.workers!);
  module.bind("assignments").toValue(adapters.assignments!);
  module.bind("listWorkers").toHigherOrderFunction(listWorkers, [${flags.appointments ? '"workers", "config"' : '"workers"'}]);
  module.bind("replaceWorkerHours").toHigherOrderFunction(replaceWorkerHours, ["workers"]);
  module.bind("listWorkersController").toHigherOrderFunction(listWorkersController, ["listWorkers"]);
  module.bind("replaceWorkerHoursController").toHigherOrderFunction(replaceWorkerHoursController, ["replaceWorkerHours"]);
` : ""}${flags.appointments ? `  module.bind("repository").toValue(adapters.repository!);
  module.bind("catalog").toValue(adapters.catalog!);
  module.bind("book").toHigherOrderFunction((repository: Registry["repository"], catalog: Registry["catalog"], config: Registry["config"]) => bookAppointment(repository, catalog, undefined, config), ["repository", "catalog", "config"]);
  module.bind("availability").toHigherOrderFunction((repository: Registry["repository"], catalog: Registry["catalog"], config: Registry["config"]) => listAvailability(repository, catalog, undefined, config), ["repository", "catalog", "config"]);
  module.bind("cancel").toHigherOrderFunction((repository: Registry["repository"], clock: Registry["clock"], config: Registry["config"]) => cancelAppointment(repository, clock, undefined, config), ["repository", "clock", "config"]);
  module.bind("reschedule").toHigherOrderFunction((repository: Registry["repository"], catalog: Registry["catalog"], clock: Registry["clock"], config: Registry["config"]) => rescheduleAppointment(repository, catalog, clock, undefined, undefined, config), ["repository", "catalog", "clock", "config"]);
  module.bind("getAppointment").toHigherOrderFunction(getAppointment, ["repository"]);
  module.bind("listAppointments").toHigherOrderFunction(listAppointments, ["repository"]);
  module.bind("listSchedule").toHigherOrderFunction(listSchedule, ["repository", "catalog"]);
  module.bind("controller").toHigherOrderFunction(bookAppointmentController, ["book"]);
  module.bind("availabilityController").toHigherOrderFunction(listAvailabilityController, ["availability"]);
  module.bind("cancelController").toHigherOrderFunction(cancelAppointmentController, ["cancel"]);
  module.bind("rescheduleController").toHigherOrderFunction(rescheduleAppointmentController, ["reschedule"]);
  module.bind("getAppointmentController").toHigherOrderFunction(getAppointmentController, ["getAppointment"]);
  module.bind("listAppointmentsController").toHigherOrderFunction(listAppointmentsController, ["listAppointments"]);
  module.bind("listScheduleController").toHigherOrderFunction(listScheduleController, ["listSchedule"]);
  module.bind("updateSettings").toHigherOrderFunction(updateSettings, ["config"]);
  module.bind("readSettings").toHigherOrderFunction((config: Registry["config"]) => () => config.settings(), ["config"]);
` : ""}  return module;
}
`;
}

function emitContainer(flags) {
  return `import { createContainer } from "@evyweb/ioctopus";
import { connectDatabase, type Database } from "./db/connection";
${flags.appointments ? `import { MemoryAppointments } from "../modules/appointment-management/infrastructure/memory-appointments.repository";
import { PostgresAppointments } from "../modules/appointment-management/infrastructure/postgres-appointments.repository";
import { ComposedBookingCatalog } from "./booking-catalog";
` : ""}${flags.auth ? `import { MemoryIdentity } from "../modules/authentication/infrastructure/memory-identity.repository";
import { PostgresIdentity } from "../modules/authentication/infrastructure/postgres-identity.repository";
` : ""}${flags.customers ? `import { MemoryCustomers } from "../modules/customer-management/infrastructure/memory-customer.repository";
import { PostgresCustomers } from "../modules/customer-management/infrastructure/postgres-customer.repository";
` : ""}${flags.services ? `import { MemoryServices } from "../modules/service-management/infrastructure/memory-service.repository";
import { PostgresServices } from "../modules/service-management/infrastructure/postgres-service.repository";
` : ""}${flags.workers ? `import { MemoryAssignments } from "../modules/worker-management/infrastructure/memory-assignment.repository";
import { MemoryWorkers } from "../modules/worker-management/infrastructure/memory-worker.repository";
import { PostgresAssignments } from "../modules/worker-management/infrastructure/postgres-assignment.repository";
import { PostgresWorkers } from "../modules/worker-management/infrastructure/postgres-worker.repository";
` : ""}import { appointmentsModule } from "./appointments.module";
import { barbershop } from "./barbershop";
import { MemoryBusinessConfig, PostgresBusinessConfig } from "./business-config";
import type { Registry } from "./types";

let database: Database | undefined;
let app: ReturnType<typeof compose> | undefined;
let currentClock: Registry["clock"] = Date.now;
const clock: Registry["clock"] = () => currentClock();

export type ComposeOptions = Partial<Registry>${
    flags.appointments ? ' & { appointments?: Registry["repository"] }' : ""
  };

function defaultAdapters() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return {
      config: new MemoryBusinessConfig(barbershop.timeZone),
${flags.appointments ? "      appointments: new MemoryAppointments(),\n" : ""}${flags.services ? "      services: new MemoryServices(),\n" : ""}${flags.workers ? "      workers: new MemoryWorkers(),\n      assignments: new MemoryAssignments(),\n" : ""}${flags.auth ? "      identity: new MemoryIdentity(),\n" : ""}${flags.customers ? "      customers: new MemoryCustomers(),\n" : ""}    };
  }
  database = connectDatabase(url);
  return {
    config: new PostgresBusinessConfig(database),
${flags.appointments ? "    appointments: new PostgresAppointments(database),\n" : ""}${flags.services ? "    services: new PostgresServices(database),\n" : ""}${flags.workers ? "    workers: new PostgresWorkers(database),\n    assignments: new PostgresAssignments(database),\n" : ""}${flags.auth ? "    identity: new PostgresIdentity(database),\n" : ""}${flags.customers ? "    customers: new PostgresCustomers(database),\n" : ""}  };
}

export function compose(options: ComposeOptions = {}) {
  const defaults = defaultAdapters();
  const config = options.config ?? defaults.config;
${flags.services ? "  const services = options.services ?? defaults.services;\n" : ""}${flags.workers ? "  const workers = options.workers ?? defaults.workers;\n" : ""}  const container = createContainer<Registry>();
  container.load(
    "appointments",
    appointmentsModule({
      config,
      clock: options.clock ?? clock,
${flags.auth ? "      identity: options.identity ?? defaults.identity,\n" : ""}${flags.customers ? "      customers: options.customers ?? defaults.customers,\n" : ""}${flags.services ? "      services,\n" : ""}${flags.workers ? "      workers,\n      assignments: options.assignments ?? defaults.assignments,\n" : ""}${flags.appointments ? "      repository: options.appointments ?? options.repository ?? defaults.appointments,\n      catalog: options.catalog ?? new ComposedBookingCatalog(services, workers, config),\n" : ""}    }),
  );
  return container;
}

export function setClock(next: Registry["clock"]) {
  currentClock = next;
}

function getApp() {
  app ??= compose();
  return app;
}

export async function closeApp() {
  const current = database;
  database = undefined;
  app = undefined;
  currentClock = Date.now;
  if (current) await current.close();
}

export const getInjection = <K extends keyof Registry>(key: K): Registry[K] =>
  getApp().get<never, K>(key);
`;
}

function emitSeed(flags) {
  return `import type { Sql } from "postgres";
${flags.auth ? 'import { hashToken } from "../modules/authentication/infrastructure/token";\n' : ""}import { barbershop } from "./barbershop";

export async function seedBarbershop(client: Sql) {
  await client\`
    insert into business (id, time_zone)
    values ('default', \${barbershop.timeZone})
    on conflict (id) do nothing
  \`;
${flags.services ? `  for (const service of barbershop.services) {
    await client\`
      insert into services (id, name, duration_minutes)
      values (\${service.id}, \${service.name}, \${service.durationMinutes})
      on conflict (id) do nothing
    \`;
  }
` : ""}${flags.workers ? `  for (const worker of barbershop.workers) {
    await client\`
      insert into workers (id, name)
      values (\${worker.id}, \${worker.name})
      on conflict (id) do nothing
    \`;
  }
` : ""}${flags.customers ? `  for (const profile of barbershop.profiles) {
    await client\`
      insert into customers (id, display_name, phone)
      values (\${profile.id}, \${profile.displayName}, \${profile.phone})
      on conflict (id) do nothing
    \`;
  }
` : ""}${flags.auth ? `  for (const identity of barbershop.identities) {
    await client\`
      insert into identities (id, role, token_hash)
      values (
        \${identity.principal.id},
        \${identity.principal.role},
        \${hashToken(identity.token)}
      )
      on conflict (id) do nothing
    \`;
  }
` : ""}}
`;
}

function applyTimeZone(destination, timeZone) {
  if (timeZone === "Asia/Jerusalem") return;
  const rewrite = (path) => {
    if (!existsSync(path)) return;
    writeFileSync(
      path,
      readFileSync(path, "utf8").replaceAll("Asia/Jerusalem", timeZone),
    );
  };
  rewrite(join(destination, "src/composition/barbershop.ts"));
  const drizzle = join(destination, "drizzle");
  if (!existsSync(drizzle)) return;
  for (const entry of readdirSync(drizzle)) {
    if (entry.endsWith(".sql")) rewrite(join(drizzle, entry));
  }
}

function writeGeneratedDocs(destination, plan) {
  if (plan.fullDefault) return;
  const modules = plan.resolved.length ? plan.resolved.join(", ") : "none";
  writeFileSync(
    join(destination, "README.md"),
    `# Generated Rails application

This standalone ${plan.profile} application was generated from an unpublished Rails checkout. Installed modules: ${modules}. Migration history: ${plan.migrationHistory}. Database adapter recorded at generation: ${plan.database}. Time zone: ${plan.timeZone}.

Use Node.js 24 and npm. Run \`npm run check\` to type-check, test, lint and build. Run \`npm start\` for the built application.

${
  has(plan, "authentication")
    ? "Sign in with a local demo token when the UI is present. Tokens are demo credentials, not production secrets.\n"
    : "This selection has no authentication module.\n"
}${
  has(plan, "customer-management")
    ? "Customers read and update their own profile. Administrators list and edit customer profiles. Profiles stay distinct from login identity.\n"
    : ""
}${
  has(plan, "appointment-management")
    ? "Customers book, cancel and reschedule through the appointment APIs. Administrators change capability settings at runtime without dropping stored rows.\n"
    : ""
}
Leave \`DATABASE_URL\` unset for the in-memory quick start. Set \`DATABASE_URL\` and run \`npm run db:migrate\` twice to persist data. Do not apply a fresh module history to a legacy database.

Read [ARCHITECTURE.md](ARCHITECTURE.md) and [AGENTS.md](AGENTS.md).
`,
  );
  writeFileSync(
    join(destination, "AGENTS.md"),
    `# Working on this application

This directory is a standalone generated application. Read [ARCHITECTURE.md](ARCHITECTURE.md) before editing. Installed modules: ${modules}.

Use Node.js 24 and npm. Run \`npm run check\` before handing off changes. Keep business rules in module entities, ports in module application and concrete bindings in \`src/composition\`. Preserve ESLint boundary checks. Do not add or remove modules in this generated snapshot. Runtime capability settings do not install modules.

${
  has(plan, "appointment-management")
    ? "Follow the booking flow in ARCHITECTURE.md. Cancellation and rescheduling honor the configured cutoff.\n"
    : ""
}
`,
  );
  writeFileSync(
    join(destination, "ARCHITECTURE.md"),
    `# Application architecture

This project is a self-contained Next.js application generated from a resolved module graph. Installed modules: ${modules}. Profile: ${plan.profile}. Migration history: ${plan.migrationHistory}.

\`rails.config.json\` records requested and resolved modules, generator version, source commit and \`published: false\`. Composition wires only the installed modules. ESLint derives the module list from discovered manifests.

${
  has(plan, "customer-management")
    ? "Customer Management owns customer profiles and authorized profile reads and writes. It depends on Authentication and does not require Appointment Management.\n"
    : ""
}${
  has(plan, "appointment-management")
    ? "Booking, availability, cancellation and rescheduling stay installed with Appointment Management. Capability settings are authorized runtime configuration.\n"
    : "This selection omits Appointment Management, so booking routes and appointment tables are absent.\n"
}
Apply migrations with \`npm run db:migrate\`. Fresh histories must not be applied to an existing populated database.
`,
  );
}

function writeShell(destination, plan) {
  if (plan.profile !== "full-stack" || plan.fullDefault || !has(plan, "authentication")) {
    return;
  }
  const customerLinks = [
    has(plan, "appointment-management") ? `["/book", "Book"]` : null,
    has(plan, "appointment-management")
      ? `["/appointments", "My appointments"]`
      : null,
    has(plan, "customer-management") ? `["/profile", "Profile"]` : null,
  ].filter(Boolean);
  const customer = "[" + customerLinks.join(", ") + "] as [string, string][]";
  const worker = has(plan, "appointment-management")
    ? `[["/schedule", "Schedule"]] as [string, string][]`
    : "[] as [string, string][]";
  const adminItems = [
    has(plan, "appointment-management") ? `["/schedule", "Schedules"]` : null,
    has(plan, "customer-management") ? `["/customers", "Customers"]` : null,
    has(plan, "service-management") && has(plan, "worker-management")
      ? `["/admin", "Settings"]`
      : null,
  ].filter(Boolean);
  const admin = "[" + adminItems.join(", ") + "] as [string, string][]";
  writeFileSync(
    join(destination, "app/ui/shell.tsx"),
    `"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "./session";

export function Shell({ children }: { children: ReactNode }) {
  const { ready, principal, signOut } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!principal && pathname !== "/") router.replace("/");
  }, [pathname, principal, ready, router]);

  const links =
    principal?.role === "customer"
      ? ${customer}
      : principal?.role === "worker"
        ? ${worker}
        : principal?.role === "administrator"
          ? ${admin}
          : [];

  return (
    <>
      <header className="app-header">
        <strong>Rails</strong>
        <nav>
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {principal ? (
          <button
            className="secondary"
            type="button"
            onClick={() => {
              signOut();
              router.replace("/");
            }}
          >
            Sign out
          </button>
        ) : (
          <span className="muted">Local demo</span>
        )}
      </header>
      <main>{ready ? children : <p className="muted">Loading…</p>}</main>
    </>
  );
}
`,
  );
}

function emitBarbershop(flags) {
  return `${flags.auth ? 'import { seededIdentities } from "../modules/authentication/infrastructure/seed";\n' : ""}${
    flags.services
      ? 'import { seededServices } from "../modules/service-management/infrastructure/seed";\n'
      : ""
  }${
    flags.workers
      ? 'import { seededWorkers } from "../modules/worker-management/infrastructure/seed";\n'
      : ""
  }${
    flags.customers
      ? 'import { seededProfiles } from "../modules/customer-management/infrastructure/seed";\n'
      : ""
  }
export const barbershop = {
  timeZone: ${JSON.stringify(flags.timeZone ?? "Asia/Jerusalem")},
  services: ${flags.services ? "seededServices" : "[]"},
  workers: ${flags.workers ? "seededWorkers" : "[]"},
  profiles: ${flags.customers ? "seededProfiles" : "[]"},
  identities: ${
    flags.auth
      ? `seededIdentities.map((entry) => ({
    token: entry.token,
    principal: { id: entry.identity.id, role: entry.identity.role, workerIds: [] },
  }))`
      : "[]"
  },
};
`;
}

export function materialize(plan, destination, name) {
  const source = templateRoot;
  for (const entry of [
    "app",
    "src",
    "tests",
    "rails.config.json",
    "README.md",
    "AGENTS.md",
    "ARCHITECTURE.md",
    "eslint.config.mjs",
    "eslint-rules",
    "tsconfig.json",
    "package.json",
    "package-lock.json",
    "docker-compose.yml",
    "env.example",
    "drizzle",
    "playwright.config.ts",
    "scripts",
  ]) {
    copyEntry(source, destination, entry);
  }
  const ignoreSource = ["gitignore", ".gitignore", ".npmignore"]
    .map((entry) => join(source, entry))
    .find((path) => existsSync(path));
  if (!ignoreSource) fail("The packaged template is missing its gitignore file.");
  cpSync(ignoreSource, join(destination, ".gitignore"));

  for (const id of ALL_MODULES) {
    if (!has(plan, id)) prune(join(destination, "src/modules", id));
  }
  if (!plan.fullDefault) {
    pruneApp(destination, plan);
    pruneTests(destination, plan);
  }
  if (plan.migrationHistory === "fresh") writeFreshMigrations(destination, plan);
  if (!plan.allModules) emitComposition(destination, plan);
  applyTimeZone(destination, plan.timeZone);
  writeGeneratedDocs(destination, plan);
  writeShell(destination, plan);
  if (plan.language !== "en" || !plan.fullDefault) {
    const layout = join(destination, "app/layout.tsx");
    if (existsSync(layout)) {
      writeFileSync(
        layout,
        readFileSync(layout, "utf8").replace('lang="en"', 'lang="' + plan.language + '"'),
      );
    }
  }

  writeJson(join(destination, "rails.config.json"), railsConfig(plan));
  for (const entry of ["package.json", "package-lock.json"]) {
    const path = join(destination, entry);
    const json = JSON.parse(readFileSync(path, "utf8"));
    json.name = name;
    if (json.packages) json.packages[""].name = name;
    writeFileSync(path, JSON.stringify(json, null, 2) + "\n");
  }
}
