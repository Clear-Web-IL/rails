export type GraphError = {
  code: string;
  message: string;
  path: string[];
};

export type Manifest = {
  id: string;
  dependencies: string[];
  conflicts: string[];
  ui?: {
    routes: Array<{
      path: string;
      file: string;
      area: string;
      requires: string[];
    }>;
    nav: Array<{
      href: string;
      label: string;
      area: string;
      roles: string[];
      requires: string[];
    }>;
    assets: string[];
    files: string[];
    messages: string[];
  };
};

export type UiComposition = GraphResult & {
  routes: Array<{
    path: string;
    file: string;
    area: string;
    module: string | null;
    requires: string[];
  }>;
  nav: Array<{
    href: string;
    label: string;
    area: string;
    roles: string[];
    module: string | null;
    requires: string[];
  }>;
  files: string[];
  assets: string[];
  messages: string[];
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
export function composeUi(
  manifests: unknown,
  resolved: unknown,
  profile: unknown,
): UiComposition;
