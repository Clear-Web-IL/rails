export type GraphError = {
  code: string;
  message: string;
  path: string[];
};

export type Manifest = {
  id: string;
  dependencies: string[];
  conflicts: string[];
};

export type GraphResult = {
  ok: boolean;
  modules: Manifest[];
  order: string[];
  errors: GraphError[];
};

export function validateManifests(input: unknown): GraphResult;
export function resolveSelection(
  manifests: unknown,
  selected: unknown,
  excluded?: unknown,
): GraphResult;
