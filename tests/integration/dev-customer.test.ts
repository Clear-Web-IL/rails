import { afterEach, expect, it, vi } from "vitest";

import { getInjection } from "@/di/container";
import { register } from "@/instrumentation";

afterEach(() => vi.unstubAllEnvs());

it("provisions a customer only when the Node development server opts in", async () => {
  const email = "customer@example.test";
  const password = "test-fixture-password";
  const accounts = getInjection("IAccountsRepository");
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("RAILS_TEST_PASSWORD", "");
  await register();
  expect(await accounts.getByEmail(email)).toBeNull();

  vi.stubEnv("RAILS_TEST_PASSWORD", password);
  vi.stubEnv("NODE_ENV", "production");
  await register();
  expect(await accounts.getByEmail(email)).toBeNull();

  vi.stubEnv("NODE_ENV", "development");
  await register();
  await register();
  const { principal } = await getInjection("ISignInUseCase")({ email, phone: "", password });
  expect(principal).toMatchObject({ roles: ["customer"], guest: false, workerIds: [] });
  expect((await accounts.list()).filter((account) => account.email === email)).toHaveLength(1);
});
