export function browserDatabaseUrl(base, { ci = false, override } = {}) {
  if (override) return override;
  if (!base) return "";
  if (ci) return base;
  const url = new URL(base);
  url.pathname = "/rails_browser";
  return url.toString();
}

export function databaseName(url) {
  return decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
}

export function maintenanceUrl(url) {
  const next = new URL(url);
  next.pathname = "/postgres";
  return next.toString();
}
