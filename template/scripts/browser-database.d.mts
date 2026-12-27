export function browserDatabaseUrl(
  base: string,
  options?: { ci?: boolean; override?: string },
): string;
export function databaseName(url: string): string;
export function maintenanceUrl(url: string): string;
