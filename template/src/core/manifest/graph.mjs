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
    if (!dependencies.ok) errors.push(dependencies.error);
    if (!conflicts.ok) errors.push(conflicts.error);
    if (!dependencies.ok || !conflicts.ok) continue;
    modules.push({
      id: item.id,
      dependencies: dependencies.values,
      conflicts: conflicts.values,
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
