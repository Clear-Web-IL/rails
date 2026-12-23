import type { GraphResult, Manifest } from "@/src/core/manifest/graph";

export type DiscoverResult = GraphResult & {
  manifests: Manifest[];
};

export function discoverModules(modulesRoot: string): DiscoverResult;
export function resolveDiscoveredSelection(
  modulesRoot: string,
  selected: unknown,
  excluded?: unknown,
): DiscoverResult;
