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
import { composeUi } from "./template/src/core/manifest/graph.mjs";
import {
  defaultSite,
  validateSite,
} from "./template/src/frontend/config/site-config.mjs";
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
  "Usage: npx @clearweb/create-rails <project-name> [--modules id,id|none] [--without id] [--profile full-stack|backend] [--database memory|postgres] [--language en|he] [--time-zone Area/City] [--config file] [--interactive]";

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
  let site;
  try {
    site = validateSite(fileConfig.site ?? defaultSite);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
  let language =
    options.language ?? fileConfig.language ?? site.locale.language ?? "en";
  let timeZone =
    options.timeZone ?? fileConfig.timeZone ?? site.locale.timeZone ?? "Asia/Jerusalem";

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
      const languageAnswer = await ask("Language [en/he] (" + language + "): ");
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
  if (!["en", "he"].includes(language)) fail("Unsupported language: " + language);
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
    site: {
      ...site,
      locale: { language, timeZone },
    },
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
  if (has(plan, "authentication")) {
    files.push(["0006_accounts", "0006_accounts.sql"]);
    files.push(["0007_guest", "0007_guest.sql"]);
    files.push(["0008_session_only", "0008_session_only.sql"]);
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

function apiKeep(plan) {
  const keep = new Set([
    "app/api/errors.ts",
    "app/api/bearer.ts",
    "app/api/health/route.ts",
    "app/api/ready/route.ts",
  ]);
  if (has(plan, "authentication")) {
    keep.add("app/api/session/route.ts");
    keep.add("app/api/auth/register/route.ts");
    keep.add("app/api/auth/sign-in/route.ts");
    keep.add("app/api/auth/sign-out/route.ts");
    keep.add("app/api/auth/recover/route.ts");
    keep.add("app/api/auth/reset/route.ts");
    keep.add("app/api/auth/accounts/route.ts");
    keep.add("app/api/auth/otp/request/route.ts");
    keep.add("app/api/auth/otp/verify/route.ts");
    keep.add("app/api/auth/identifiers/route.ts");
    if (has(plan, "appointment-management")) {
      keep.add("app/api/auth/guest/transfer/route.ts");
    }
  }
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
    keep.add("app/api/workers/[id]/route.ts");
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
  if (plan.profile === "full-stack") keep.add("app/api/contact/route.ts");
  return keep;
}

function pruneApp(destination, plan) {
  const discovered = discoverModules(join(destination, "src/modules"));
  if (!discovered.ok) fail(discovered.errors.map((entry) => entry.message).join("\n"));
  const ui = composeUi(discovered.manifests, plan.resolved, plan.profile);
  if (!ui.ok) fail(ui.errors.map((entry) => entry.message).join("\n"));

  const keep = apiKeep(plan);
  keep.add("app/layout.tsx");
  keep.add("app/globals.css");
  if (plan.profile === "full-stack") {
    for (const file of ui.files) keep.add(file);
    keep.add("app/error.tsx");
    keep.add("app/not-found.tsx");
    if (!has(plan, "authentication")) {
      keep.delete("src/frontend/composition/AuthViews.tsx");
    }
    if (!has(plan, "service-management")) {
      keep.delete("src/frontend/composition/ServicesView.tsx");
    }
    if (!has(plan, "service-management") || !has(plan, "worker-management")) {
      keep.delete("src/frontend/composition/AdminView.tsx");
    }
    if (!has(plan, "customer-management") || !has(plan, "appointment-management")) {
      keep.delete("src/frontend/composition/CustomersAdminView.tsx");
    }
  } else {
    keep.add("app/page.tsx");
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
  if (existsSync(join(destination, "src/frontend"))) {
    const walkFrontend = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walkFrontend(path);
        else {
          const relative = path
            .slice(destination.length + 1)
            .replaceAll("\\", "/");
          if (!keep.has(relative)) prune(path);
        }
      }
    };
    walkFrontend(join(destination, "src/frontend"));
  }
  if (existsSync(join(destination, "public"))) {
    const walkPublic = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walkPublic(path);
        else {
          const relative = path
            .slice(destination.length + 1)
            .replaceAll("\\", "/");
          if (plan.profile !== "full-stack" || !keep.has(relative)) prune(path);
        }
      }
    };
    walkPublic(join(destination, "public"));
  }
  const removeEmpty = (dir, root) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) removeEmpty(join(dir, entry.name), root);
    }
    if (dir !== root && readdirSync(dir).length === 0) {
      prune(dir);
    }
  };
  removeEmpty(join(destination, "app"), join(destination, "app"));
  removeEmpty(join(destination, "src/frontend"), join(destination, "src/frontend"));
  removeEmpty(join(destination, "public"), join(destination, "public"));

  if (plan.profile !== "full-stack") {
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
    writeFileSync(
      join(destination, "app/globals.css"),
      `* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
`,
    );
    prune(join(destination, "src/frontend"));
    prune(join(destination, "FRONTEND_ARCHITECTURE.md"));
    prune(join(destination, "UI.md"));
    prune(join(destination, "src/core/contact.ts"));
    prune(join(destination, "public"));
  }

  if (plan.profile === "full-stack") {
    writeUiContributions(destination, ui);
    writeMessages(destination, plan);
    writeAdminView(destination, plan);
    writeCustomersPage(destination, plan);
    writeCompositionPublic(destination, plan);
  }
}

function pruneTests(destination, plan) {
  const keep = new Set([
    "tests/unit/graph.test.ts",
    "tests/unit/registry.test.ts",
    "tests/unit/module-boundaries.test.ts",
    "tests/unit/boundaries.test.ts",
    "tests/unit/env.test.ts",
    "tests/unit/errors.test.ts",
    "tests/unit/browser-database.test.ts",
  ]);
  if (has(plan, "authentication")) {
    keep.add("tests/unit/identity.test.ts");
    keep.add("tests/unit/accounts.test.ts");
    keep.add("tests/unit/guest.test.ts");
    keep.add("tests/otp.ts");
    keep.add("tests/session.ts");
    if (has(plan, "appointment-management")) {
      keep.add("tests/unit/guest-booking.test.ts");
      keep.add("tests/integration/guest.test.ts");
    }
    if (has(plan, "customer-management") && has(plan, "appointment-management")) {
      keep.add("tests/integration/auth.test.ts");
      keep.add("tests/integration/guest-profile.test.ts");
      if (plan.profile === "full-stack") {
        keep.add("tests/browser/guest-profile.spec.ts");
      }
    }
  }
  if (plan.profile === "full-stack") {
    keep.add("tests/unit/site-config.test.ts");
    keep.add("tests/unit/messages.test.ts");
    keep.add("tests/unit/contact.test.ts");
    keep.add("tests/unit/frontend-architecture.test.ts");
    keep.add("tests/browser/website.spec.ts");
    keep.add("tests/browser/helpers.ts");
    keep.add("tests/browser/auth.spec.ts");
    keep.add("tests/unit/api-client.test.ts");
    if (has(plan, "authentication")) {
      keep.add("tests/browser/errors.spec.ts");
    }
  }
  if (has(plan, "customer-management")) {
    keep.add("tests/unit/customers.test.ts");
    keep.add("tests/integration/customers.test.ts");
    keep.add("tests/db/customers.test.ts");
    keep.add("tests/db/accounts.test.ts");
    if (plan.profile === "full-stack") {
      keep.add("tests/browser/customers.spec.ts");
      keep.add("tests/browser/helpers.ts");
      keep.add("tests/browser/website.spec.ts");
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
      keep.add("tests/browser/guest.spec.ts");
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
${auth ? 'export { identities, identifiers, otpChallenges, recoveries, sessions, verifications } from "@/src/modules/authentication/infrastructure/schema";\n' : ""}${
      customers
        ? 'export { customers } from "@/src/modules/customer-management/infrastructure/schema";\n'
        : ""
    }${
      workers
        ? `export {
  staffAssignments,
  workerHours,
  workers,
} from "@/src/modules/worker-management/infrastructure/schema";
`
        : ""
    }${services ? 'export { services } from "@/src/modules/service-management/infrastructure/schema";\n' : ""}${
      appointments
        ? 'export { appointments } from "@/src/modules/appointment-management/infrastructure/schema";\n'
        : ""
    }
export const business = pgTable("business", {
  id: text("id").primaryKey(),
  timeZone: text("time_zone").notNull(),
  bookingEnabled: boolean("booking_enabled").notNull().default(true),
  cancellationEnabled: boolean("cancellation_enabled").notNull().default(true),
  rescheduleEnabled: boolean("reschedule_enabled").notNull().default(true),
  changeCutoffMinutes: integer("change_cutoff_minutes").notNull().default(0),
  workerMode: text("worker_mode").notNull().default("multiple"),
  guestBookingEnabled: boolean("guest_booking_enabled").notNull().default(true),
  guestRetentionDays: integer("guest_retention_days").notNull().default(30),
});
`,
  );

  writeFileSync(
    join(composition, "identify.ts"),
    auth
      ? workers
        ? `import type { IdentifyCaller } from "@/src/modules/authentication/public";
import type { Principal } from "@/src/modules/authentication/public";
import type { AssignmentRepository } from "@/src/modules/worker-management/public";

export const identifyPrincipal =
  (identify: IdentifyCaller, assignments: AssignmentRepository) =>
  async (token: string | null): Promise<Principal> => {
    const identity = await identify(token);
    return {
      id: identity.id,
      role: identity.role,
      workerIds: await assignments.forIdentity(identity.id),
      guest: identity.guest === true,
    };
  };

export type IdentifyPrincipal = ReturnType<typeof identifyPrincipal>;
`
        : `import type { IdentifyCaller } from "@/src/modules/authentication/public";
import type { Principal } from "@/src/modules/authentication/public";

export const identifyPrincipal =
  (identify: IdentifyCaller) =>
  async (token: string | null): Promise<Principal> => {
    const identity = await identify(token);
    return { id: identity.id, role: identity.role, workerIds: [], guest: identity.guest === true };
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
    if (!customers) {
      prune(join(composition, "register-customer.ts"));
      prune(join(composition, "remove-customer.ts"));
      prune(join(composition, "customer-usage.ts"));
    } else if (!appointments) {
      writeFileSync(
        join(composition, "customer-usage.ts"),
        `import type { CustomerUsage } from "@/src/modules/customer-management/public";

export const unusedCustomer: CustomerUsage = {
  async customerInUse() {
    return false;
  },
};
`,
      );
    }
    if (!appointments) prune(join(composition, "transfer-guest-appointments.ts"));
    if (!workers) prune(join(composition, "create-staff-account.ts"));
  }
}

function emitTypes(flags) {
  return `import type { BusinessConfig } from "@/src/core/config";
${
    flags.auth
      ? `import type { Identity, IdentityRepository, Principal } from "@/src/modules/authentication/public";
import type { IdentifyCaller } from "@/src/modules/authentication/public";
import type { IdentifyPrincipal } from "@/src/composition/identify";
import type { registerAccount } from "@/src/modules/authentication/application/use-cases/register-account.use-case";
import type { signInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
import type { signOut } from "@/src/modules/authentication/application/use-cases/sign-out.use-case";
import type { recoverAccount } from "@/src/modules/authentication/application/use-cases/recover-account.use-case";
import type { resetPassword } from "@/src/modules/authentication/application/use-cases/reset-password.use-case";
import type { createAccountController, recoverAccountController, registerAccountController, resetPasswordController, signInController, signOutController } from "@/src/modules/authentication/interface-adapters/account.controller";
`
      : ""
  }${
    flags.customers
      ? `import type { CustomerRepository } from "@/src/modules/customer-management/public";
import type { GetOwnProfile, GetProfile } from "@/src/modules/customer-management/application/use-cases/get-profile.use-case";
import type { ListProfiles } from "@/src/modules/customer-management/application/use-cases/list-profiles.use-case";
import type { UpdateProfile } from "@/src/modules/customer-management/application/use-cases/update-profile.use-case";
import type { DeleteCustomer } from "@/src/modules/customer-management/application/use-cases/delete-customer.use-case";
import type { CustomerUsage } from "@/src/modules/customer-management/public";
import type { getOwnProfileController, getProfileController } from "@/src/modules/customer-management/interface-adapters/get-profile.controller";
import type { listProfilesController } from "@/src/modules/customer-management/interface-adapters/list-profiles.controller";
import type { updateProfileController } from "@/src/modules/customer-management/interface-adapters/update-profile.controller";
import type { deleteCustomerController } from "@/src/modules/customer-management/interface-adapters/delete-customer.controller";
import type { RemoveCustomer } from "@/src/composition/remove-customer";
`
      : ""
  }${
    flags.appointments
      ? `import type { AppointmentsRepository } from "@/src/modules/appointment-management/public";
import type { BookingCatalog } from "@/src/modules/appointment-management/public";
import type { BookAppointment } from "@/src/modules/appointment-management/application/use-cases/book-appointment.use-case";
import type { CancelAppointment, Clock } from "@/src/modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import type { GetAppointment } from "@/src/modules/appointment-management/application/use-cases/get-appointment.use-case";
import type { ListAppointments } from "@/src/modules/appointment-management/application/use-cases/list-appointments.use-case";
import type { ListAvailability } from "@/src/modules/appointment-management/application/use-cases/list-availability.use-case";
import type { ListSchedule } from "@/src/modules/appointment-management/application/use-cases/list-schedule.use-case";
import type { RescheduleAppointment } from "@/src/modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import type { bookAppointmentController } from "@/src/modules/appointment-management/interface-adapters/book-appointment.controller";
import type { cancelAppointmentController } from "@/src/modules/appointment-management/interface-adapters/cancel-appointment.controller";
import type { getAppointmentController } from "@/src/modules/appointment-management/interface-adapters/get-appointment.controller";
import type { listAppointmentsController } from "@/src/modules/appointment-management/interface-adapters/list-appointments.controller";
import type { listAvailabilityController } from "@/src/modules/appointment-management/interface-adapters/list-availability.controller";
import type { listScheduleController } from "@/src/modules/appointment-management/interface-adapters/list-schedule.controller";
import type { rescheduleAppointmentController } from "@/src/modules/appointment-management/interface-adapters/reschedule-appointment.controller";
import type { UpdateSettings } from "@/src/composition/update-settings";
import type { CapabilitySettings } from "@/src/core/config";
`
      : ""
  }${
    flags.services
      ? `import type { ServiceRepository } from "@/src/modules/service-management/public";
import type { ListServices } from "@/src/modules/service-management/application/use-cases/list-services.use-case";
import type { UpdateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import type { CreateService } from "@/src/modules/service-management/application/use-cases/create-service.use-case";
import type { DeleteService } from "@/src/modules/service-management/application/use-cases/delete-service.use-case";
import type { ServiceUsage } from "@/src/modules/service-management/public";
import type { listServicesController } from "@/src/modules/service-management/interface-adapters/list-services.controller";
import type { updateServiceController } from "@/src/modules/service-management/interface-adapters/update-service.controller";
import type { createServiceController } from "@/src/modules/service-management/interface-adapters/create-service.controller";
import type { deleteServiceController } from "@/src/modules/service-management/interface-adapters/delete-service.controller";
`
      : ""
  }${
    flags.workers
      ? `import type { AssignmentRepository, WorkerRepository } from "@/src/modules/worker-management/public";
import type { ListWorkers } from "@/src/modules/worker-management/application/use-cases/list-workers.use-case";
import type { ReplaceWorkerHours } from "@/src/modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import type { UpdateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
import type { CreateWorker } from "@/src/modules/worker-management/application/use-cases/create-worker.use-case";
import type { DeleteWorker } from "@/src/modules/worker-management/application/use-cases/delete-worker.use-case";
import type { WorkerUsage } from "@/src/modules/worker-management/public";
import type { listWorkersController } from "@/src/modules/worker-management/interface-adapters/list-workers.controller";
import type { replaceWorkerHoursController } from "@/src/modules/worker-management/interface-adapters/replace-worker-hours.controller";
import type { updateWorkerController } from "@/src/modules/worker-management/interface-adapters/update-worker.controller";
import type { createWorkerController } from "@/src/modules/worker-management/interface-adapters/create-worker.controller";
import type { deleteWorkerController } from "@/src/modules/worker-management/interface-adapters/delete-worker.controller";
`
      : ""
  }
export type Registry = {
  config: BusinessConfig;
  clock: ${flags.appointments ? "Clock" : "() => number"};
${
    flags.auth
      ? "  identity: IdentityRepository;\n  identifyIdentity: IdentifyCaller;\n  identify: IdentifyPrincipal;\n  identifyController: IdentifyPrincipal;\n  registerAccount: ReturnType<typeof registerAccount>;\n  registerCustomer: (input: { email?: string; identifier?: string; password: string; verificationToken?: string; displayName?: string }) => ReturnType<Registry[\"registerAccount\"]>;\n  signInWithPassword: ReturnType<typeof signInWithPassword>;\n  signOut: ReturnType<typeof signOut>;\n  recoverAccount: ReturnType<typeof recoverAccount>;\n  resetPassword: ReturnType<typeof resetPassword>;\n  createStaffAccount: (principal: Principal, input: { email: string; password: string; role: string; workerId?: string }) => Promise<Identity>;\n  registerAccountController: ReturnType<typeof registerAccountController>;\n  signInController: ReturnType<typeof signInController>;\n  signOutController: ReturnType<typeof signOutController>;\n  recoverAccountController: ReturnType<typeof recoverAccountController>;\n  resetPasswordController: ReturnType<typeof resetPasswordController>;\n  createAccountController: ReturnType<typeof createAccountController>;\n  requestOtpController: (body: unknown, key?: string) => Promise<{ message: string; otp?: string }>;\n  verifyOtpController: (body: unknown) => Promise<{ token?: string; identity?: unknown; verificationToken?: string }>;\n  addIdentifierController: (principal: Principal, body: unknown) => Promise<{ kind: string; value: string }>;\n"
      : ""
  }${
    flags.customers
      ? "  customers: CustomerRepository;\n  getOwnProfile: GetOwnProfile;\n  getProfile: GetProfile;\n  listProfiles: ListProfiles;\n  updateProfile: UpdateProfile;\n  getOwnProfileController: ReturnType<typeof getOwnProfileController>;\n  getProfileController: ReturnType<typeof getProfileController>;\n  listProfilesController: ReturnType<typeof listProfilesController>;\n  updateProfileController: ReturnType<typeof updateProfileController>;\n  customerUsage: CustomerUsage;\n  deleteCustomer: DeleteCustomer;\n  removeCustomer: RemoveCustomer;\n  deleteCustomerController: ReturnType<typeof deleteCustomerController>;\n"
      : ""
  }${
    flags.services
      ? "  services: ServiceRepository;\n  serviceUsage: ServiceUsage;\n  listServices: ListServices;\n  createService: CreateService;\n  updateService: UpdateService;\n  deleteService: DeleteService;\n  listServicesController: ReturnType<typeof listServicesController>;\n  createServiceController: ReturnType<typeof createServiceController>;\n  updateServiceController: ReturnType<typeof updateServiceController>;\n  deleteServiceController: ReturnType<typeof deleteServiceController>;\n"
      : ""
  }${
    flags.workers
      ? "  workers: WorkerRepository;\n  assignments: AssignmentRepository;\n  workerUsage: WorkerUsage;\n  listWorkers: ListWorkers;\n  createWorker: CreateWorker;\n  replaceWorkerHours: ReplaceWorkerHours;\n  updateWorker: UpdateWorker;\n  deleteWorker: DeleteWorker;\n  listWorkersController: ReturnType<typeof listWorkersController>;\n  createWorkerController: ReturnType<typeof createWorkerController>;\n  replaceWorkerHoursController: ReturnType<typeof replaceWorkerHoursController>;\n  updateWorkerController: ReturnType<typeof updateWorkerController>;\n  deleteWorkerController: ReturnType<typeof deleteWorkerController>;\n"
      : ""
  }${
    flags.appointments
      ? "  repository: AppointmentsRepository;\n  catalog: BookingCatalog;\n  book: BookAppointment;\n  availability: ListAvailability;\n  cancel: CancelAppointment;\n  reschedule: RescheduleAppointment;\n  getAppointment: GetAppointment;\n  listAppointments: ListAppointments;\n  listSchedule: ListSchedule;\n  controller: ReturnType<typeof bookAppointmentController>;\n  availabilityController: ReturnType<typeof listAvailabilityController>;\n  cancelController: ReturnType<typeof cancelAppointmentController>;\n  rescheduleController: ReturnType<typeof rescheduleAppointmentController>;\n  getAppointmentController: ReturnType<typeof getAppointmentController>;\n  listAppointmentsController: ReturnType<typeof listAppointmentsController>;\n  listScheduleController: ReturnType<typeof listScheduleController>;\n  updateSettings: UpdateSettings;\n  readSettings: () => Promise<CapabilitySettings>;\n  transferGuestAppointments: (principal: Principal, verificationToken: string) => Promise<{ transferred: string[] }>;\n"
      : ""
  }};
`;
}

function emitModule(flags) {
  return `import { createModule } from "@evyweb/ioctopus";
${flags.appointments ? `import { bookAppointment } from "@/src/modules/appointment-management/application/use-cases/book-appointment.use-case";
import { cancelAppointment } from "@/src/modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import { getAppointment } from "@/src/modules/appointment-management/application/use-cases/get-appointment.use-case";
import { listAppointments } from "@/src/modules/appointment-management/application/use-cases/list-appointments.use-case";
import { listAvailability } from "@/src/modules/appointment-management/application/use-cases/list-availability.use-case";
import { listSchedule } from "@/src/modules/appointment-management/application/use-cases/list-schedule.use-case";
import { rescheduleAppointment } from "@/src/modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import { bookAppointmentController } from "@/src/modules/appointment-management/interface-adapters/book-appointment.controller";
import { cancelAppointmentController } from "@/src/modules/appointment-management/interface-adapters/cancel-appointment.controller";
import { getAppointmentController } from "@/src/modules/appointment-management/interface-adapters/get-appointment.controller";
import { listAppointmentsController } from "@/src/modules/appointment-management/interface-adapters/list-appointments.controller";
import { listAvailabilityController } from "@/src/modules/appointment-management/interface-adapters/list-availability.controller";
import { listScheduleController } from "@/src/modules/appointment-management/interface-adapters/list-schedule.controller";
import { rescheduleAppointmentController } from "@/src/modules/appointment-management/interface-adapters/reschedule-appointment.controller";
` : ""}${flags.services ? `import { listServices } from "@/src/modules/service-management/application/use-cases/list-services.use-case";
import { createService } from "@/src/modules/service-management/application/use-cases/create-service.use-case";
import { updateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import { deleteService } from "@/src/modules/service-management/application/use-cases/delete-service.use-case";
import { listServicesController } from "@/src/modules/service-management/interface-adapters/list-services.controller";
import { createServiceController } from "@/src/modules/service-management/interface-adapters/create-service.controller";
import { updateServiceController } from "@/src/modules/service-management/interface-adapters/update-service.controller";
import { deleteServiceController } from "@/src/modules/service-management/interface-adapters/delete-service.controller";
import { ${flags.appointments ? "appointmentCatalogUsage" : "unusedCatalog"} } from "@/src/composition/catalog-usage";
` : ""}${flags.workers && !flags.services ? `import { ${flags.appointments ? "appointmentCatalogUsage" : "unusedCatalog"} } from "@/src/composition/catalog-usage";
` : ""}${flags.workers ? `import { listWorkers } from "@/src/modules/worker-management/application/use-cases/list-workers.use-case";
import { createWorker } from "@/src/modules/worker-management/application/use-cases/create-worker.use-case";
import { replaceWorkerHours } from "@/src/modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import { updateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
import { deleteWorker } from "@/src/modules/worker-management/application/use-cases/delete-worker.use-case";
import { listWorkersController } from "@/src/modules/worker-management/interface-adapters/list-workers.controller";
import { createWorkerController } from "@/src/modules/worker-management/interface-adapters/create-worker.controller";
import { replaceWorkerHoursController } from "@/src/modules/worker-management/interface-adapters/replace-worker-hours.controller";
import { updateWorkerController } from "@/src/modules/worker-management/interface-adapters/update-worker.controller";
import { deleteWorkerController } from "@/src/modules/worker-management/interface-adapters/delete-worker.controller";
` : ""}${flags.auth ? `import { identifyCaller } from "@/src/modules/authentication/application/use-cases/identify-caller.use-case";
import { identifyPrincipal } from "@/src/composition/identify";
import { registerAccount } from "@/src/modules/authentication/application/use-cases/register-account.use-case";
import { signInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
import { signOut } from "@/src/modules/authentication/application/use-cases/sign-out.use-case";
import { recoverAccount } from "@/src/modules/authentication/application/use-cases/recover-account.use-case";
import { resetPassword } from "@/src/modules/authentication/application/use-cases/reset-password.use-case";
import { createAccount } from "@/src/modules/authentication/application/use-cases/create-account.use-case";
import { createAccountController, recoverAccountController, registerAccountController, resetPasswordController, signInController, signOutController } from "@/src/modules/authentication/interface-adapters/account.controller";
import { requestOtp } from "@/src/modules/authentication/application/use-cases/request-otp.use-case";
import { verifyOtp } from "@/src/modules/authentication/application/use-cases/verify-otp.use-case";
import { addIdentifier } from "@/src/modules/authentication/application/use-cases/add-identifier.use-case";
import { addIdentifierController, requestOtpController, verifyOtpController } from "@/src/modules/authentication/interface-adapters/otp.controller";
import { createOtpDelivery } from "@/src/modules/authentication/infrastructure/otp-delivery";
import { Forbidden } from "@/src/core/errors";
${flags.appointments ? 'import { transferGuestAppointments } from "@/src/composition/transfer-guest-appointments";\n' : ""}${flags.customers ? 'import { registerCustomer } from "@/src/composition/register-customer";\nimport { removeCustomer } from "@/src/composition/remove-customer";\nimport { ' + (flags.appointments ? "appointmentCustomerUsage" : "unusedCustomer") + ' } from "@/src/composition/customer-usage";\n' : ""}${flags.workers ? 'import { createStaffAccount } from "@/src/composition/create-staff-account";\n' : ""}` : ""}${flags.appointments ? `import { updateSettings } from "@/src/composition/update-settings";
` : ""}${flags.customers ? `import { getOwnProfile, getProfile } from "@/src/modules/customer-management/application/use-cases/get-profile.use-case";
import { listProfiles } from "@/src/modules/customer-management/application/use-cases/list-profiles.use-case";
import { updateProfile } from "@/src/modules/customer-management/application/use-cases/update-profile.use-case";
import { deleteCustomer } from "@/src/modules/customer-management/application/use-cases/delete-customer.use-case";
import { getOwnProfileController, getProfileController } from "@/src/modules/customer-management/interface-adapters/get-profile.controller";
import { listProfilesController } from "@/src/modules/customer-management/interface-adapters/list-profiles.controller";
import { updateProfileController } from "@/src/modules/customer-management/interface-adapters/update-profile.controller";
import { deleteCustomerController } from "@/src/modules/customer-management/interface-adapters/delete-customer.controller";
` : ""}import type { Registry } from "@/src/composition/types";

export function appointmentsModule(adapters: Partial<Registry> & Pick<Registry, "config" | "clock">) {
  const module = createModule<Registry>();
  module.bind("config").toValue(adapters.config);
  module.bind("clock").toValue(adapters.clock);
${flags.auth ? `  module.bind("identity").toValue(adapters.identity!);
  module.bind("identifyIdentity").toHigherOrderFunction(identifyCaller, ["identity"]);
  module.bind("identify").toHigherOrderFunction(identifyPrincipal, [${flags.workers ? '"identifyIdentity", "assignments"' : '"identifyIdentity"'}]);
  module.bind("identifyController").toHigherOrderFunction((identify: Registry["identify"]) => identify, ["identify"]);
  module.bind("registerAccount").toHigherOrderFunction(registerAccount, ["identity", "clock"]);
  module.bind("registerCustomer").toHigherOrderFunction(${flags.customers ? 'registerCustomer, ["registerAccount", "customers"]' : '(register: Registry["registerAccount"]) => (input: { email?: string; identifier?: string; password: string; verificationToken?: string; displayName?: string }) => register(input), ["registerAccount"]'});
  module.bind("signInWithPassword").toHigherOrderFunction(signInWithPassword, ["identity", "clock"]);
  module.bind("signOut").toHigherOrderFunction(signOut, ["identity"]);
  module.bind("recoverAccount").toHigherOrderFunction(recoverAccount, ["identity", "clock"]);
  module.bind("resetPassword").toHigherOrderFunction(resetPassword, ["identity", "clock"]);
  module.bind("createStaffAccount").toHigherOrderFunction(${
    flags.workers
      ? '(identity: Registry["identity"], assignments: Registry["assignments"]) => createStaffAccount(createAccount(identity), assignments), ["identity", "assignments"]'
      : '(identity: Registry["identity"]) => { const create = createAccount(identity); return (principal: Parameters<Registry["createStaffAccount"]>[0], input: Parameters<Registry["createStaffAccount"]>[1]) => create(principal, input); }, ["identity"]'
  });
  module.bind("registerAccountController").toHigherOrderFunction(registerAccountController, ["registerCustomer"]);
  module.bind("signInController").toHigherOrderFunction(signInController, ["signInWithPassword"]);
  module.bind("signOutController").toHigherOrderFunction(signOutController, ["signOut"]);
  module.bind("recoverAccountController").toHigherOrderFunction(recoverAccountController, ["recoverAccount"]);
  module.bind("resetPasswordController").toHigherOrderFunction(resetPasswordController, ["resetPassword"]);
  module.bind("createAccountController").toHigherOrderFunction(createAccountController, ["createStaffAccount"]);
  module.bind("requestOtpController").toHigherOrderFunction((identity: Registry["identity"], clock: Registry["clock"], config: Registry["config"]) => requestOtpController(requestOtp(identity, clock, createOtpDelivery(), async () => (await config.settings()).guestRetentionDays ?? 30)), ["identity", "clock", "config"]);
  module.bind("verifyOtpController").toHigherOrderFunction((identity: Registry["identity"], clock: Registry["clock"], config: Registry["config"]) => verifyOtpController(async (input) => { if (input.purpose === "guest") { const settings = await config.settings(); if (!settings.guestBookingEnabled) throw new Forbidden(); } return verifyOtp(identity, clock)(input); }), ["identity", "clock", "config"]);
  module.bind("addIdentifierController").toHigherOrderFunction((identity: Registry["identity"], clock: Registry["clock"]) => addIdentifierController(addIdentifier(identity, clock)), ["identity", "clock"]);
${flags.appointments ? '  module.bind("transferGuestAppointments").toHigherOrderFunction(transferGuestAppointments, ["identity", "repository", "clock"]);\n' : ""}` : ""}${flags.customers ? `  module.bind("customers").toValue(adapters.customers!);
  module.bind("getOwnProfile").toHigherOrderFunction(getOwnProfile, ["customers"]);
  module.bind("getProfile").toHigherOrderFunction(getProfile, ["customers"]);
  module.bind("listProfiles").toHigherOrderFunction(listProfiles, ["customers"]);
  module.bind("updateProfile").toHigherOrderFunction(updateProfile, ["customers"]);
  module.bind("getOwnProfileController").toHigherOrderFunction(getOwnProfileController, ["getOwnProfile"]);
  module.bind("getProfileController").toHigherOrderFunction(getProfileController, ["getProfile"]);
  module.bind("listProfilesController").toHigherOrderFunction(listProfilesController, ["listProfiles"]);
  module.bind("updateProfileController").toHigherOrderFunction(updateProfileController, ["updateProfile"]);
  module.bind("customerUsage").${flags.appointments ? 'toHigherOrderFunction(appointmentCustomerUsage, ["repository"])' : "toValue(unusedCustomer)"};
  module.bind("deleteCustomer").toHigherOrderFunction(deleteCustomer, ["customers", "customerUsage"]);
  module.bind("removeCustomer").toHigherOrderFunction(removeCustomer, ["deleteCustomer", "identity"]);
  module.bind("deleteCustomerController").toHigherOrderFunction(deleteCustomerController, ["removeCustomer"]);
` : ""}${flags.services ? `  module.bind("services").toValue(adapters.services!);
  module.bind("serviceUsage").${flags.appointments ? 'toHigherOrderFunction(appointmentCatalogUsage, ["repository"])' : "toValue(unusedCatalog)"};
  module.bind("listServices").toHigherOrderFunction(listServices, ["services", "config"]);
  module.bind("createService").toHigherOrderFunction(createService, ["services"]);
  module.bind("updateService").toHigherOrderFunction(updateService, ["services"]);
  module.bind("deleteService").toHigherOrderFunction(deleteService, ["services", "serviceUsage"]);
  module.bind("listServicesController").toHigherOrderFunction(listServicesController, ["listServices"]);
  module.bind("createServiceController").toHigherOrderFunction(createServiceController, ["createService"]);
  module.bind("updateServiceController").toHigherOrderFunction(updateServiceController, ["updateService"]);
  module.bind("deleteServiceController").toHigherOrderFunction(deleteServiceController, ["deleteService"]);
` : ""}${flags.workers ? `  module.bind("workers").toValue(adapters.workers!);
  module.bind("assignments").toValue(adapters.assignments!);
  module.bind("workerUsage").${flags.appointments ? 'toHigherOrderFunction(appointmentCatalogUsage, ["repository"])' : "toValue(unusedCatalog)"};
  module.bind("listWorkers").toHigherOrderFunction(listWorkers, [${flags.appointments ? '"workers", "config"' : '"workers"'}]);
  module.bind("createWorker").toHigherOrderFunction(createWorker, ["workers"]);
  module.bind("replaceWorkerHours").toHigherOrderFunction(replaceWorkerHours, ["workers"]);
  module.bind("updateWorker").toHigherOrderFunction(updateWorker, ["workers"]);
  module.bind("deleteWorker").toHigherOrderFunction(deleteWorker, ["workers", "assignments", "workerUsage"]);
  module.bind("listWorkersController").toHigherOrderFunction(listWorkersController, ["listWorkers"]);
  module.bind("createWorkerController").toHigherOrderFunction(createWorkerController, ["createWorker"]);
  module.bind("replaceWorkerHoursController").toHigherOrderFunction(replaceWorkerHoursController, ["replaceWorkerHours"]);
  module.bind("updateWorkerController").toHigherOrderFunction(updateWorkerController, ["updateWorker"]);
  module.bind("deleteWorkerController").toHigherOrderFunction(deleteWorkerController, ["deleteWorker"]);
` : ""}${flags.appointments ? `  module.bind("repository").toValue(adapters.repository!);
  module.bind("catalog").toValue(adapters.catalog!);
  module.bind("book").toHigherOrderFunction((repository: Registry["repository"], catalog: Registry["catalog"], config: Registry["config"], clock: Registry["clock"]) => bookAppointment(repository, catalog, undefined, config, clock), ["repository", "catalog", "config", "clock"]);
  module.bind("availability").toHigherOrderFunction((repository: Registry["repository"], catalog: Registry["catalog"], config: Registry["config"], clock: Registry["clock"]) => listAvailability(repository, catalog, undefined, config, clock), ["repository", "catalog", "config", "clock"]);
  module.bind("cancel").toHigherOrderFunction((repository: Registry["repository"], clock: Registry["clock"], config: Registry["config"]) => cancelAppointment(repository, clock, undefined, config), ["repository", "clock", "config"]);
  module.bind("reschedule").toHigherOrderFunction((repository: Registry["repository"], catalog: Registry["catalog"], clock: Registry["clock"], config: Registry["config"]) => rescheduleAppointment(repository, catalog, clock, undefined, undefined, config), ["repository", "catalog", "clock", "config"]);
  module.bind("getAppointment").toHigherOrderFunction(getAppointment, ["repository", "clock"]);
  module.bind("listAppointments").toHigherOrderFunction(listAppointments, ["repository", "clock"]);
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
import { connectDatabase, type Database } from "@/src/composition/db/connection";
import { validateRuntimeEnv } from "@/src/core/env";
${flags.appointments ? `import { MemoryAppointments } from "@/src/modules/appointment-management/infrastructure/memory-appointments.repository";
import { PostgresAppointments } from "@/src/modules/appointment-management/infrastructure/postgres-appointments.repository";
import { ComposedBookingCatalog } from "@/src/composition/booking-catalog";
` : ""}${flags.auth ? `import { MemoryIdentity } from "@/src/modules/authentication/infrastructure/memory-identity.repository";
import { PostgresIdentity } from "@/src/modules/authentication/infrastructure/postgres-identity.repository";
` : ""}${flags.customers ? `import { MemoryCustomers } from "@/src/modules/customer-management/infrastructure/memory-customer.repository";
import { PostgresCustomers } from "@/src/modules/customer-management/infrastructure/postgres-customer.repository";
` : ""}${flags.services ? `import { MemoryServices } from "@/src/modules/service-management/infrastructure/memory-service.repository";
import { PostgresServices } from "@/src/modules/service-management/infrastructure/postgres-service.repository";
` : ""}${flags.workers ? `import { MemoryAssignments } from "@/src/modules/worker-management/infrastructure/memory-assignment.repository";
import { MemoryWorkers } from "@/src/modules/worker-management/infrastructure/memory-worker.repository";
import { PostgresAssignments } from "@/src/modules/worker-management/infrastructure/postgres-assignment.repository";
import { PostgresWorkers } from "@/src/modules/worker-management/infrastructure/postgres-worker.repository";
` : ""}import { appointmentsModule } from "@/src/composition/appointments.module";
import { barbershop } from "@/src/composition/barbershop";
import { MemoryBusinessConfig, PostgresBusinessConfig } from "@/src/composition/business-config";
import type { Registry } from "@/src/composition/types";

let database: Database | undefined;
let app: ReturnType<typeof compose> | undefined;
let currentClock: Registry["clock"] = Date.now;
const clock: Registry["clock"] = () => currentClock();

export type ComposeOptions = Partial<Registry>${
    flags.appointments ? ' & { appointments?: Registry["repository"] }' : ""
  };

function defaultAdapters() {
  validateRuntimeEnv();
  const url = process.env.DATABASE_URL;
  if (!url) {
    return {
      config: new MemoryBusinessConfig(barbershop.timeZone),
${flags.appointments ? "      appointments: new MemoryAppointments(),\n" : ""}${flags.services ? "      services: new MemoryServices(),\n" : ""}${flags.workers ? "      workers: new MemoryWorkers(),\n      assignments: new MemoryAssignments(),\n" : ""}${flags.auth ? "      identity: new MemoryIdentity({ clock }),\n" : ""}${flags.customers ? "      customers: new MemoryCustomers(),\n" : ""}    };
  }
  database = connectDatabase(url);
  return {
    config: new PostgresBusinessConfig(database),
${flags.appointments ? "    appointments: new PostgresAppointments(database),\n" : ""}${flags.services ? "    services: new PostgresServices(database),\n" : ""}${flags.workers ? "    workers: new PostgresWorkers(database),\n    assignments: new PostgresAssignments(database),\n" : ""}${flags.auth ? "    identity: new PostgresIdentity(database, { clock }),\n" : ""}${flags.customers ? "    customers: new PostgresCustomers(database),\n" : ""}  };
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
${flags.auth ? 'import { hashPassword } from "@/src/modules/authentication/infrastructure/password";\n' : ""}import { barbershop } from "@/src/composition/barbershop";

export async function attachLocalAccounts(client: Sql) {
  if (process.env.NODE_ENV === "production") return;
  const identities = await client\`select to_regclass('public.identities') as name\`;
  const identifiers = await client\`
    select to_regclass('public.identity_identifiers') as name
  \`;
  if (!identities[0]?.name || !identifiers[0]?.name) return;
${
  flags.auth
    ? `  for (const identity of barbershop.identities) {
    const passwordHash = await hashPassword(identity.password);
    await client\`
      update identities
      set email = \${identity.email}, password_hash = \${passwordHash}
      where id = \${identity.principal.id}
        and (password_hash is null or email is null)
    \`;
    await client\`
      insert into identity_identifiers (id, identity_id, kind, value, verified_at)
      values (
        \${identity.principal.id + "-email"},
        \${identity.principal.id},
        \${"email"},
        \${identity.email},
        \${0}
      )
      on conflict (kind, value) do nothing
    \`;
  }
`
    : ""
}}

export async function seedBarbershop(client: Sql) {
  await client\`
    insert into business (id, time_zone)
    values ('default', \${barbershop.timeZone})
    on conflict (id) do nothing
  \`;
${flags.services ? `  for (const service of barbershop.services) {
    await client\`
      insert into services (id, name, name_he, duration_minutes)
      values (
        \${service.id},
        \${service.name},
        \${service.names.he},
        \${service.durationMinutes}
      )
      on conflict (id) do nothing
    \`;
  }
` : ""}${flags.workers ? `  for (const worker of barbershop.workers) {
    await client\`
      insert into workers (id, name, name_he)
      values (\${worker.id}, \${worker.name}, \${worker.names.he})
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
      insert into identities (id, role)
      values (
        \${identity.principal.id},
        \${identity.principal.role}
      )
      on conflict (id) do nothing
    \`;
  }
` : ""}  await attachLocalAccounts(client);
}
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

This standalone ${plan.profile} application was generated from an unpublished Rails checkout. Installed modules: ${modules}. Migration history: ${plan.migrationHistory}. Database adapter recorded at generation: ${plan.database}. Time zone: ${plan.timeZone}. Language: ${plan.language}.
${
  plan.profile === "full-stack"
    ? "Open the public website, then sign in when Authentication is installed. Edit src/frontend/config/site.ts to change branding and public copy.\n"
    : "This backend profile has no website shell.\n"
}

Use Node.js 24 and npm. Run \`npm run check\` to type-check, test, lint and build. That script clears \`DATABASE_URL\`. Run \`npm start\` for the built application.

${
  has(plan, "authentication")
    ? "Sign in with email and password. Local development accounts use password local-password and are not production secrets.\n"
    : "This selection has no authentication module.\n"
}${
  has(plan, "customer-management")
    ? "Customers read and update their own profile. Administrators list, search, open a profile in a modal, edit and remove unused customer profiles. Profiles stay distinct from login identity.\n"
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

Use Node.js 24 and npm. Run \`npm run check\` before handing off changes. That script clears \`DATABASE_URL\`. Reuse the existing error classes and \`app/api/errors.ts\`. Localize failures by stable \`code\` and do not retry a write whose outcome is unknown.${
    plan.profile === "full-stack"
      ? " For UI changes also run \`npm run test:browser\`. Browser tests use their own port, build output and database."
      : ""
  } When persistence, schema or migrations change, run \`npm run db:migrate\` and \`npm run test:db\`. \`npm run test:db\` reads \`DATABASE_URL\` from the environment or \`.env\`. After a failed browser run, diagnose the environment before retrying. If the second run fails the same way, stop and report. After the matching checks pass, stop. Keep business rules in module entities, ports in module application and concrete bindings in \`src/composition\`. Preserve ESLint boundary checks. Do not add or remove modules in this generated snapshot. Runtime capability settings do not install modules.

${
  has(plan, "appointment-management")
    ? "Follow the booking flow in ARCHITECTURE.md. Cancellation and rescheduling honor the configured cutoff.\n"
    : ""
}${
  plan.profile === "full-stack"
    ? "\nRead and follow [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) before any frontend change. Keep App Router entries thin, put business UI in feature folders keyed by installed module IDs, and import other features only through public.ts.\n"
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
    ? "Customer Management owns customer profiles and authorized profile reads, writes and unused-customer removal. It depends on Authentication and does not require Appointment Management.\n"
    : ""
}${
  has(plan, "appointment-management")
    ? "Booking, availability, cancellation and rescheduling stay installed with Appointment Management. Capability settings are authorized runtime configuration.\n"
    : "This selection omits Appointment Management, so booking routes and appointment tables are absent.\n"
}
Apply migrations with \`npm run db:migrate\`. Fresh histories must not be applied to an existing populated database. API failures return \`{ error, code }\`. Unexpected failures return HTTP 500 without internal details. See [ERRORS.md](ERRORS.md).
${
  plan.profile === "full-stack"
    ? "\nBrowser routes in `app/` stay thin and delegate to `src/frontend`. Shared UI lives in `src/frontend/components`, `hooks`, `providers`, `lib`, `config`, `styles` and `i18n`. Public pages live in `src/frontend/website`. Each installed module owns `src/frontend/features/<id>` with views, components, hooks, API clients, messages and `public.ts`. Frontend composition binds those public interfaces from the resolved manifests. See [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) and [UI.md](UI.md).\n"
    : ""
}`,
  );
}

function writeMessages(destination, plan) {
  const features = [
    ["authentication", "authentication"],
    ["appointment-management", "appointment"],
    ["customer-management", "customer"],
    ["service-management", "service"],
    ["worker-management", "worker"],
  ].filter(([id]) => has(plan, id));
  const imports = [
    'import sharedEn from "./messages/en.json";',
    'import sharedHe from "./messages/he.json";',
    'import websiteEn from "../website/messages/en.json";',
    'import websiteHe from "../website/messages/he.json";',
    ...features.flatMap(([id, alias]) => [
      `import ${alias}En from "../features/${id}/messages/en.json";`,
      `import ${alias}He from "../features/${id}/messages/he.json";`,
    ]),
  ];
  const spread = (lang) =>
    ["shared", "website", ...features.map(([, alias]) => alias)]
      .map((alias) => `    ...${alias}${lang},`)
      .join("\n");
  const featureImports = features.flatMap(([id, alias]) => [
    `import ${alias}En from "../features/${id}/messages/en.json";`,
    `import ${alias}He from "../features/${id}/messages/he.json";`,
  ]);
  const featureSpread = (lang) =>
    features.map(([, alias]) => `    ...${alias}${lang},`).join("\n") || "";
  writeFileSync(
    join(destination, "src/frontend/composition/messages.ts"),
    `${featureImports.join("\n")}

export const featureMessages = {
  en: {
${featureSpread("En")}
  },
  he: {
${featureSpread("He")}
  },
};
`,
  );
}

function writeCustomersPage(destination, plan) {
  if (!has(plan, "customer-management")) return;
  const withHistory =
    has(plan, "appointment-management") &&
    has(plan, "service-management") &&
    has(plan, "worker-management");
  writeFileSync(
    join(destination, "app/(staff)/customers/page.tsx"),
    withHistory
      ? `import { CustomersAdminView } from "@/frontend/composition/CustomersAdminView";

export default function CustomersPage() {
  return <CustomersAdminView />;
}
`
      : `import { CustomersView } from "@/frontend/features/customer-management/public";

export default function CustomersPage() {
  return <CustomersView />;
}
`,
  );
}

function writeAdminView(destination, plan) {
  if (!has(plan, "service-management") || !has(plan, "worker-management")) return;
  const appointments = has(plan, "appointment-management");
  writeFileSync(
    join(destination, "src/frontend/composition/AdminView.tsx"),
    `"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
${
  appointments
    ? `import {
  CapabilitySettingsSection,
  fetchSettings,
  type CapabilitySettings,
} from "@/frontend/features/appointment-management/public";
`
    : ""
}import { ServiceAdminSection, fetchServices } from "@/frontend/features/service-management/public";
import { WorkerAdminSection, fetchWorkers } from "@/frontend/features/worker-management/public";
import type { Service } from "@/frontend/features/service-management/public";
import type { Worker } from "@/frontend/features/worker-management/public";

export function AdminView() {
  const { principal } = useSession();
  const { t } = useLocale();
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [denied, setDenied] = useState(false);
${appointments ? "  const [settings, setSettings] = useState<CapabilitySettings | null>(null);\n" : ""}
  const load = async () => {
    setLoading(true);
    try {
      const catalog = await fetchServices();
      const staff = await fetchWorkers();
      setServices(catalog.services);
      setWorkers(staff.workers);
${
  appointments
    ? `      try {
        setSettings(await fetchSettings());
      } catch {
        setSettings(null);
      }
`
    : ""
}    } catch {
      setError(t("settingsFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!principal) return;
    if (principal.role !== "administrator") {
      setDenied(true);
      setLoading(false);
      return;
    }
    void load();
  }, [principal]);

  if (!principal) return <p className="muted">{t("signInToSettings")}</p>;
  if (denied || principal.role !== "administrator") {
    return (
      <p className="error" data-testid="admin-denied">
        {t("adminDenied")}
      </p>
    );
  }
  if (loading) return <p className="muted">{t("loadingSettings")}</p>;

  return (
    <section className="stack">
      <h1>{t("settingsTitle")}</h1>
      <p className="muted">{t("settingsLead")}</p>
      {error ? (
        <p className="error" data-testid="admin-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="ok" data-testid="admin-notice">
          {notice}
        </p>
      ) : null}
${
  appointments
    ? `      {settings ? (
        <CapabilitySettingsSection
          settings={settings}
          onSaved={(next) => {
            setSettings(next);
            setNotice(t("capabilitiesUpdated"));
            setError("");
            void load();
          }}
          onError={(message) => {
            setError(message);
            setNotice("");
          }}
        />
      ) : null}
`
    : ""
}      <ServiceAdminSection
        services={services}
        onSaved={() => {
          setNotice(t("serviceUpdated"));
          setError("");
          void load();
        }}
        onError={(message) => {
          setError(message);
          setNotice("");
        }}
      />
      <WorkerAdminSection
        workers={workers}
        onSaved={(kind) => {
          setNotice(kind === "hours" ? t("hoursUpdated") : t("workerUpdated"));
          setError("");
          void load();
        }}
        onError={(message) => {
          setError(message);
          setNotice("");
        }}
      />
    </section>
  );
}
`,
  );
}

function writeCompositionPublic(destination, plan) {
  const exports = [
    'export { hasRoute, uiNav, uiRoutes } from "./contributions";',
    'export type { UiArea, UiNavItem, UiRole, UiRoute } from "./contributions";',
  ];
  if (has(plan, "service-management") && has(plan, "worker-management")) {
    exports.unshift('export { AdminView } from "./AdminView";');
  }
  if (has(plan, "authentication")) {
    exports.unshift(
      'export { ComposedSignInView, ComposedRegisterView } from "./AuthViews";',
    );
  }
  if (has(plan, "service-management")) {
    exports.unshift('export { ComposedServicesView } from "./ServicesView";');
  }
  if (has(plan, "customer-management") && has(plan, "appointment-management")) {
    exports.unshift('export { CustomersAdminView } from "./CustomersAdminView";');
  }
  writeFileSync(
    join(destination, "src/frontend/composition/public.ts"),
    exports.join("\n") + "\n",
  );
}

function writeUiContributions(destination, ui) {
  const routes = ui.routes
    .map(
      (route) =>
        `  { path: ${JSON.stringify(route.path)}, file: ${JSON.stringify(route.file)}, area: ${JSON.stringify(route.area)}, module: ${JSON.stringify(route.module)} }`,
    )
    .join(",\n");
  const nav = ui.nav
    .map(
      (item) =>
        `  { href: ${JSON.stringify(item.href)}, label: ${JSON.stringify(item.label)}, area: ${JSON.stringify(item.area)}, roles: ${JSON.stringify(item.roles)}, module: ${JSON.stringify(item.module)} }`,
    )
    .join(",\n");
  writeFileSync(
    join(destination, "src/frontend/composition/contributions.ts"),
    `export type UiArea = "public" | "customer" | "staff";
export type UiRole = "anonymous" | "customer" | "worker" | "administrator";

export type UiNavItem = {
  href: string;
  label: string;
  area: UiArea;
  roles: UiRole[];
  module: string | null;
};

export type UiRoute = {
  path: string;
  file: string;
  area: UiArea;
  module: string | null;
};

export const uiRoutes: UiRoute[] = [
${routes}
];

export const uiNav: UiNavItem[] = [
${nav}
];

export function hasRoute(path: string) {
  return uiRoutes.some((route) => route.path === path);
}
`,
  );
}

function writeLanguage(destination, plan) {
  if (plan.profile !== "full-stack") return;
  const path = join(destination, "src/frontend/config/defaults.ts");
  if (!existsSync(path)) return;
  writeFileSync(
    path,
    `import type { SiteLanguage } from "./site";\n\nexport const defaultLanguage: SiteLanguage = ${JSON.stringify(plan.language)};\n`,
  );
}

function writeSite(destination, plan) {
  if (plan.profile !== "full-stack") return;
  const path = join(destination, "src/frontend/config/site.ts");
  if (!existsSync(path)) return;
  writeFileSync(
    path,
    `import { validateSite } from "./site-config.mjs";\n\nexport const site = validateSite(${JSON.stringify(plan.site, null, 2)});\n\nexport type SiteLanguage = keyof typeof site.copy;\nexport type SiteConfig = typeof site;\n`,
  );
}

function emitBarbershop(flags) {
  return `${flags.auth ? 'import { seededIdentities } from "@/src/modules/authentication/infrastructure/seed";\n' : ""}${
    flags.services
      ? 'import { seededServices } from "@/src/modules/service-management/infrastructure/seed";\n'
      : ""
  }${
    flags.workers
      ? 'import { seededWorkers } from "@/src/modules/worker-management/infrastructure/seed";\n'
      : ""
  }${
    flags.customers
      ? 'import { seededProfiles } from "@/src/modules/customer-management/infrastructure/seed";\n'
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
    email: entry.email,
    password: entry.password,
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
    "vitest.config.ts",
    "package.json",
    "package-lock.json",
    "docker-compose.yml",
    "env.example",
    "drizzle",
    "playwright.config.ts",
    "next.config.mjs",
    "scripts",
    "UI.md",
    "PRODUCTION.md",
    "FRONTEND_ARCHITECTURE.md",
    "ERRORS.md",
    "public",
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
  } else if (plan.profile === "full-stack") {
    const discovered = discoverModules(join(destination, "src/modules"));
    const ui = composeUi(discovered.manifests, plan.resolved, plan.profile);
    if (!ui.ok) fail(ui.errors.map((entry) => entry.message).join("\n"));
    writeUiContributions(destination, ui);
  }
  if (plan.migrationHistory === "fresh") writeFreshMigrations(destination, plan);
  if (!plan.allModules) emitComposition(destination, plan);
  applyTimeZone(destination, plan.timeZone);
  writeGeneratedDocs(destination, plan);
  writeLanguage(destination, plan);
  writeSite(destination, plan);

  writeJson(join(destination, "rails.config.json"), railsConfig(plan));
  for (const entry of ["package.json", "package-lock.json"]) {
    const path = join(destination, entry);
    const json = JSON.parse(readFileSync(path, "utf8"));
    json.name = name;
    if (json.packages) json.packages[""].name = name;
    writeFileSync(path, JSON.stringify(json, null, 2) + "\n");
  }
}
