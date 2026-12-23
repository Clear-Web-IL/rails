import type { GraphResult, Manifest } from "./graph";

export type DiscoverResult = GraphResult & {
  manifests: Manifest[];
};

export function discoverModules(modulesRoot: string): DiscoverResult;
export function resolveDiscoveredSelection(
  modulesRoot: string,
  selected: unknown,
  excluded?: unknown,
): DiscoverResult;
