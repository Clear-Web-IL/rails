import { ESLint } from "eslint";
import { it, expect } from "vitest";
const lint = new ESLint();
it.each([
  [
    "src/application/use-cases/probe.ts",
    "../../infrastructure/repositories/appointments.repository",
  ],
  [
    "src/entities/probe.ts",
    "../application/repositories/appointments.repository.interface",
  ],
  [
    "app/probe.ts",
    "../src/application/use-cases/appointments/book-appointment.use-case",
  ],
])("rejects an invalid dependency in %s", async (filePath, path) => {
  const [report] = await lint.lintText('import "' + path + '";', { filePath });
  expect(report.messages.map((m) => m.ruleId)).toContain(
    "boundaries/element-types",
  );
});
