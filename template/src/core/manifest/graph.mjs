const ID = /^[a-z][a-z0-9-]*$/;

function error(code, message, path = []) {
  return { code, message, path };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function stringList(value, field, id) {
  if (value === undefined) return { ok: true, values: [] };
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${id} has a malformed ${field} list.`),
    };
  }
  return { ok: true, values: value };
}

const UI_PATH = /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+|\/\[[a-z0-9-]+\])*)?$/;
const UI_FILE = /^(app|src\/frontend)\/.+\.(tsx|ts|json|css|mjs)$/;
const UI_ASSET = /^(app|src\/frontend|public)\/.+\.(css|svg|png|jpg|jpeg|webp|ico)$/;
const UI_AREAS = new Set(["public", "customer", "staff"]);
const UI_ROLES = new Set(["anonymous", "customer", "worker", "administrator"]);

function parseUiList(value, field, id, parseItem) {
  if (value === undefined) return { ok: true, values: [] };
  if (!Array.isArray(value)) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${id} has a malformed ui.${field} list.`),
    };
  }
  const values = [];
  for (const item of value) {
    const parsed = parseItem(item);
    if (!parsed.ok) {
      return {
        ok: false,
        error: error("malformed", `Manifest ${id} has a malformed ui.${field} entry.`),
      };
    }
    values.push(parsed.value);
  }
  return { ok: true, values };
}

function parseUi(item) {
  if (item.ui === undefined) {
    return { ok: true, ui: { routes: [], nav: [], assets: [], files: [], messages: [] } };
  }
  if (!isRecord(item.ui)) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${item.id} has a malformed ui contribution.`),
    };
  }
  const routes = parseUiList(item.ui.routes, "routes", item.id, (entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.path !== "string" ||
      !UI_PATH.test(entry.path) ||
      typeof entry.file !== "string" ||
      !UI_FILE.test(entry.file) ||
      typeof entry.area !== "string" ||
      !UI_AREAS.has(entry.area)
    ) {
      return { ok: false };
    }
    const requires = stringList(entry.requires, "requires", item.id);
    if (!requires.ok) return { ok: false };
    return {
      ok: true,
      value: {
        path: entry.path,
        file: entry.file,
        area: entry.area,
        requires: requires.values,
      },
    };
  });
  if (!routes.ok) return routes;
  const nav = parseUiList(item.ui.nav, "nav", item.id, (entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.href !== "string" ||
      !UI_PATH.test(entry.href) ||
      typeof entry.label !== "string" ||
      !entry.label ||
      typeof entry.area !== "string" ||
      !UI_AREAS.has(entry.area) ||
      !Array.isArray(entry.roles) ||
      entry.roles.some((role) => typeof role !== "string" || !UI_ROLES.has(role))
    ) {
      return { ok: false };
    }
    const requires = stringList(entry.requires, "requires", item.id);
    if (!requires.ok) return { ok: false };
    return {
      ok: true,
      value: {
        href: entry.href,
        label: entry.label,
        area: entry.area,
        roles: entry.roles,
        requires: requires.values,
      },
    };
  });
  if (!nav.ok) return nav;
  const assets = stringList(item.ui.assets, "assets", item.id);
  if (!assets.ok) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${item.id} has a malformed ui.assets list.`),
    };
  }
  if (assets.values.some((asset) => !UI_FILE.test(asset) && !UI_ASSET.test(asset))) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${item.id} has a malformed ui.assets list.`),
    };
  }
  const files = stringList(item.ui.files, "files", item.id);
  if (!files.ok) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${item.id} has a malformed ui.files list.`),
    };
  }
  if (files.values.some((file) => !UI_FILE.test(file) && !UI_ASSET.test(file))) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${item.id} has a malformed ui.files list.`),
    };
  }
  const messages = stringList(item.ui.messages, "messages", item.id);
  if (!messages.ok) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${item.id} has a malformed ui.messages list.`),
    };
  }
  if (messages.values.some((file) => !/^src\/frontend\/.+\.json$/.test(file))) {
    return {
      ok: false,
      error: error("malformed", `Manifest ${item.id} has a malformed ui.messages list.`),
    };
  }
  return {
    ok: true,
    ui: {
      routes: routes.values,
      nav: nav.values,
      assets: assets.values,
      files: files.values,
      messages: messages.values,
    },
  };
}

const WEBSITE_SHELL = {
  routes: [
    { path: "/", file: "app/(site)/page.tsx", area: "public", module: null, requires: [] },
    { path: "/about", file: "app/(site)/about/page.tsx", area: "public", module: null, requires: [] },
    { path: "/contact", file: "app/(site)/contact/page.tsx", area: "public", module: null, requires: [] },
    { path: "/privacy-policy", file: "app/(site)/privacy-policy/page.tsx", area: "public", module: null, requires: [] },
    { path: "/accessibility-statement", file: "app/(site)/accessibility-statement/page.tsx", area: "public", module: null, requires: [] },
    { path: "/terms-of-use", file: "app/(site)/terms-of-use/page.tsx", area: "public", module: null, requires: [] },
  ],
  nav: [
    { href: "/", label: "home", area: "public", roles: ["anonymous", "customer", "worker", "administrator"], module: null, requires: [] },
    { href: "/about", label: "about", area: "public", roles: ["anonymous", "customer", "worker", "administrator"], module: null, requires: [] },
    { href: "/contact", label: "contact", area: "public", roles: ["anonymous", "customer", "worker", "administrator"], module: null, requires: [] },
  ],
  files: [
    "app/layout.tsx",
    "app/globals.css",
    "app/sitemap.ts",
    "app/robots.ts",
    "app/(site)/layout.tsx",
    "app/(site)/page.tsx",
    "app/(site)/about/page.tsx",
    "app/(site)/contact/page.tsx",
    "app/(site)/privacy-policy/page.tsx",
    "app/(site)/accessibility-statement/page.tsx",
    "app/(site)/terms-of-use/page.tsx",
    "app/(customer)/layout.tsx",
    "app/(staff)/layout.tsx",
    "app/api/contact/route.ts",
    "src/core/contact.ts",
    "src/frontend/components/feedback/ConfirmDialog.tsx",
    "src/frontend/components/feedback/Status.tsx",
    "src/frontend/components/forms/Field.tsx",
    "src/frontend/components/forms/TextInput.tsx",
    "src/frontend/components/layout/AppHeader.tsx",
    "src/frontend/components/layout/AppMain.tsx",
    "src/frontend/components/layout/AppNav.tsx",
    "src/frontend/components/layout/AppShell.tsx",
    "src/frontend/components/layout/Brand.tsx",
    "src/frontend/components/layout/LanguageSwitch.tsx",
    "src/frontend/components/layout/SessionActions.tsx",
    "src/frontend/components/ui/Button.tsx",
    "src/frontend/components/ui/Card.tsx",
    "src/frontend/components/ui/Modal.tsx",
    "src/frontend/components/ui/Tabs.tsx",
    "src/frontend/components/ui/SkipLink.tsx",
    "src/frontend/components/ui/index.ts",
    "src/frontend/composition/AdminView.tsx",
    "src/frontend/composition/AuthViews.tsx",
    "src/frontend/composition/ServicesView.tsx",
    "src/frontend/composition/CustomersAdminView.tsx",
    "src/frontend/composition/contributions.ts",
    "src/frontend/composition/public.ts",
    "src/frontend/composition/messages.ts",
    "src/frontend/lib/ui.ts",
    "src/frontend/config/defaults.ts",
    "src/frontend/hooks/useNow.ts",
    "src/frontend/i18n/config.ts",
    "src/frontend/i18n/messages/en.json",
    "src/frontend/i18n/messages/he.json",
    "src/frontend/lib/api.ts",
    "src/frontend/lib/cutoff.ts",
    "src/frontend/lib/errors.ts",
    "src/frontend/lib/format.ts",
    "src/frontend/lib/names.ts",
    "src/frontend/lib/types.ts",
    "src/frontend/providers/LocaleProvider.tsx",
    "src/frontend/providers/SessionProvider.tsx",
    "src/frontend/styles/components.css",
    "src/frontend/styles/tokens.css",
    "src/frontend/website/api/contact.api.ts",
    "src/frontend/website/components/LegalPage.tsx",
    "src/frontend/website/components/PublicShell.tsx",
    "src/frontend/website/components/SiteFooter.tsx",
    "src/frontend/config/site-config.d.mts",
    "src/frontend/config/site-config.mjs",
    "src/frontend/config/site.ts",
    "src/frontend/website/content/site.ts",
    "src/frontend/website/messages/en.json",
    "src/frontend/website/messages/he.json",
    "src/frontend/website/sections/AboutHero.tsx",
    "src/frontend/website/sections/AboutStory.tsx",
    "src/frontend/website/sections/ContactCTA.tsx",
    "src/frontend/website/sections/HomeHero.tsx",
    "src/frontend/website/sections/OurStory.tsx",
    "src/frontend/website/sections/OurValues.tsx",
    "src/frontend/website/views/AboutView.tsx",
    "src/frontend/website/views/AccessibilityStatementView.tsx",
    "src/frontend/website/views/ContactView.tsx",
    "src/frontend/website/views/HomeView.tsx",
    "src/frontend/website/views/PrivacyPolicyView.tsx",
    "src/frontend/website/views/TermsOfUseView.tsx",
    "public/brand/barbershop.svg",
    "public/brand/clinic.svg",
  ],
};

function installed(requires, resolved) {
  return requires.every((id) => resolved.includes(id));
}

export function composeUi(manifests, resolved, profile) {
  const graph = validateManifests(manifests);
  if (!graph.ok) return { ...graph, routes: [], nav: [], files: [], assets: [], messages: [] };
  if (profile !== "full-stack") {
    return { ok: true, routes: [], nav: [], files: [], assets: [], messages: [], errors: [] };
  }
  if (!Array.isArray(resolved) || resolved.some((id) => typeof id !== "string")) {
    return {
      ok: false,
      routes: [],
      nav: [],
      files: [],
      assets: [],
      messages: [],
      errors: [error("malformed", "Resolved modules must be an array of ids.")],
    };
  }

  const byId = new Map(graph.modules.map((module) => [module.id, module]));
  const routes = WEBSITE_SHELL.routes.map((route) => ({ ...route }));
  const nav = WEBSITE_SHELL.nav.map((item) => ({ ...item }));
  const files = new Set(WEBSITE_SHELL.files);
  const assets = new Set(["public/brand/barbershop.svg", "public/brand/clinic.svg"]);
  const messages = new Set([
    "src/frontend/i18n/messages/en.json",
    "src/frontend/i18n/messages/he.json",
    "src/frontend/website/messages/en.json",
    "src/frontend/website/messages/he.json",
  ]);
  const errors = [];
  const claimed = new Map(routes.map((route) => [route.path, "website"]));

  for (const id of resolved) {
    const module = byId.get(id);
    if (!module) {
      errors.push(error("missing", `Unknown module ${id}.`, [id]));
      continue;
    }
    for (const route of module.ui.routes) {
      if (!installed(route.requires, resolved)) continue;
      if (claimed.has(route.path)) {
        errors.push(
          error(
            "collision",
            `UI route ${route.path} is claimed by ${claimed.get(route.path)} and ${id}.`,
            [claimed.get(route.path), id],
          ),
        );
        continue;
      }
      claimed.set(route.path, id);
      routes.push({ ...route, module: id });
      files.add(route.file);
    }
    for (const item of module.ui.nav) {
      if (!installed(item.requires, resolved)) continue;
      nav.push({ ...item, module: id });
    }
    for (const asset of module.ui.assets) {
      assets.add(asset);
      files.add(asset);
    }
    for (const file of module.ui.files) files.add(file);
    for (const file of module.ui.messages) {
      messages.add(file);
      files.add(file);
    }
  }

  if (errors.length) {
    return { ok: false, routes: [], nav: [], files: [], assets: [], messages: [], errors };
  }
  return {
    ok: true,
    routes,
    nav,
    files: [...files],
    assets: [...assets],
    messages: [...messages],
    errors: [],
  };
}

export function validateManifests(input) {
  const errors = [];
  if (!Array.isArray(input)) {
    return {
      ok: false,
      modules: [],
      order: [],
      errors: [error("malformed", "Manifests must be an array.")],
    };
  }

  const modules = [];
  const seen = new Set();
  for (const item of input) {
    if (!isRecord(item) || typeof item.id !== "string" || !ID.test(item.id)) {
      errors.push(error("malformed", "Each manifest needs a stable lowercase id."));
      continue;
    }
    if (seen.has(item.id)) {
      errors.push(error("duplicate", `Duplicate module id ${item.id}.`, [item.id]));
      continue;
    }
    seen.add(item.id);
    const dependencies = stringList(item.dependencies, "dependencies", item.id);
    const conflicts = stringList(item.conflicts, "conflicts", item.id);
    const ui = parseUi(item);
    if (!dependencies.ok) errors.push(dependencies.error);
    if (!conflicts.ok) errors.push(conflicts.error);
    if (!ui.ok) errors.push(ui.error);
    if (!dependencies.ok || !conflicts.ok || !ui.ok) continue;
    modules.push({
      id: item.id,
      dependencies: dependencies.values,
      conflicts: conflicts.values,
      ui: ui.ui,
    });
  }

  const byId = new Map(modules.map((module) => [module.id, module]));
  for (const module of modules) {
    for (const dependency of module.dependencies) {
      if (dependency === module.id) {
        errors.push(
          error("cycle", `Module ${module.id} depends on itself.`, [module.id, module.id]),
        );
      } else if (!byId.has(dependency)) {
        errors.push(
          error(
            "missing",
            `Module ${module.id} depends on missing module ${dependency}.`,
            [module.id, dependency],
          ),
        );
      }
    }
    for (const conflict of module.conflicts) {
      if (conflict === module.id) {
        errors.push(
          error("conflict", `Module ${module.id} conflicts with itself.`, [module.id]),
        );
      } else if (!byId.has(conflict)) {
        errors.push(
          error(
            "missing",
            `Module ${module.id} conflicts with missing module ${conflict}.`,
            [module.id, conflict],
          ),
        );
      }
    }
  }

  const cycle = findCycle(modules, byId);
  if (cycle) {
    errors.push(error("cycle", `Dependency cycle: ${cycle.join(" -> ")}.`, cycle));
  }

  if (errors.length) {
    return { ok: false, modules, order: [], errors };
  }
  return { ok: true, modules, order: topologicalOrder(modules), errors: [] };
}

export function resolveSelection(manifests, selected, excluded = []) {
  const graph = validateManifests(manifests);
  if (!graph.ok) return graph;

  const byId = new Map(graph.modules.map((module) => [module.id, module]));
  const errors = [];
  if (!Array.isArray(selected) || selected.some((id) => typeof id !== "string")) {
    return {
      ok: false,
      modules: graph.modules,
      order: [],
      errors: [error("malformed", "Selected modules must be an array of ids.")],
    };
  }
  const excludedSet = new Set(excluded);
  const needed = new Set();
  const visit = (id, path) => {
    if (excludedSet.has(id)) {
      errors.push(
        error(
          "missing",
          `Required module ${id} was excluded.`,
          [...path, id],
        ),
      );
      return;
    }
    const module = byId.get(id);
    if (!module) {
      errors.push(error("missing", `Unknown module ${id}.`, [...path, id]));
      return;
    }
    if (needed.has(id)) return;
    needed.add(id);
    for (const dependency of module.dependencies) visit(dependency, [...path, id]);
  };
  for (const id of selected) visit(id, []);

  const chosen = graph.modules.filter((module) => needed.has(module.id));
  for (const module of chosen) {
    for (const conflict of module.conflicts) {
      if (needed.has(conflict)) {
        errors.push(
          error(
            "conflict",
            `Modules ${module.id} and ${conflict} cannot be installed together.`,
            [module.id, conflict],
          ),
        );
      }
    }
  }

  if (errors.length) {
    return { ok: false, modules: chosen, order: [], errors };
  }
  return {
    ok: true,
    modules: chosen,
    order: topologicalOrder(chosen),
    errors: [],
  };
}

function findCycle(modules, byId) {
  const visiting = new Set();
  const visited = new Set();
  const stack = [];

  const walk = (id) => {
    if (visiting.has(id)) {
      const start = stack.indexOf(id);
      return [...stack.slice(start), id];
    }
    if (visited.has(id) || !byId.has(id)) return null;
    visiting.add(id);
    stack.push(id);
    for (const dependency of byId.get(id).dependencies) {
      const cycle = walk(dependency);
      if (cycle) return cycle;
    }
    stack.pop();
    visiting.delete(id);
    visited.add(id);
    return null;
  };

  for (const module of modules) {
    const cycle = walk(module.id);
    if (cycle) return cycle;
  }
  return null;
}

function topologicalOrder(modules) {
  const remaining = new Map(
    modules.map((module) => [module.id, new Set(module.dependencies)]),
  );
  const order = [];
  while (remaining.size) {
    const ready = [...remaining.entries()]
      .filter(([, deps]) => [...deps].every((id) => !remaining.has(id)))
      .map(([id]) => id)
      .sort();
    if (!ready.length) break;
    for (const id of ready) {
      remaining.delete(id);
      order.push(id);
    }
  }
  return order;
}
