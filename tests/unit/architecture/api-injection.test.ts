import { ESLint } from "eslint";
import { expect, it } from "vitest";

// Exercise the project's ESLint config with in-memory edits to real files.
const lint = new ESLint();
const route = "app/api/health/route.ts";
const header = 'import { getInjection } from "@/di/container";\n';

async function errors(code: string, filePath = route) {
  const [result] = await lint.lintText(code, { filePath });
  return result.messages.map(({ ruleId, severity }) => [ruleId, severity]);
}

it.each([
  ["direct call", header + 'getInjection("IGetHealthUseCase");'],
  ["constant", header + 'const key = "IGetHealthUseCase"; getInjection(key);'],
  ["repository", header + 'getInjection("IAppointmentsRepository");'],
  ["import alias", 'import { getInjection as get } from "@/di/container"; get("IClockService");'],
  ["mixed keys", header + 'getInjection(Math.random() ? "IGetHealthController" : "IGetHealthUseCase");'],
  ["unknown key", header + "declare const key: any; getInjection(key);"],
])("rejects %s in API code", async (_, code) => {
  expect(await errors(code)).toEqual([["rails/api-controller", 2]]);
}, 30_000);

it.each([
  ["controller", header + 'getInjection("IGetHealthController");'],
  ["controller constant", header + 'const key = "IGetHealthController"; getInjection(key);'],
  ["controller union", header + 'getInjection(Math.random() ? "IGetHealthController" : "IGetWorkersController");'],
  ["unrelated function", 'function getInjection(s: string) { return s; } getInjection("IGetHealthUseCase");'],
  ["comment", '// getInjection("IAppointmentsRepository")'],
])("allows %s in API code", async (_, code) => {
  expect(await errors(code)).toEqual([]);
}, 30_000);

it("keeps the page's settings lookup outside the API rule", async () => {
  expect(await errors(header + 'getInjection("IGetSettingsUseCase");', "app/page.tsx")).toEqual([]);
});
