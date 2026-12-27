import { expect, it } from "vitest";
import {
  browserDatabaseUrl,
  databaseName,
  maintenanceUrl,
} from "../../scripts/browser-database.mjs";

it("uses a separate local database for browser tests", () => {
  expect(
    browserDatabaseUrl("postgres://rails:rails@localhost:5433/rails"),
  ).toBe("postgres://rails:rails@localhost:5433/rails_browser");
  expect(
    browserDatabaseUrl("postgres://rails:rails@localhost:5432/rails", {
      ci: true,
    }),
  ).toBe("postgres://rails:rails@localhost:5432/rails");
  expect(
    browserDatabaseUrl("postgres://rails:rails@localhost:5433/rails", {
      override: "postgres://rails:rails@localhost:5433/custom",
    }),
  ).toBe("postgres://rails:rails@localhost:5433/custom");
  expect(browserDatabaseUrl("")).toBe("");
  expect(databaseName("postgres://rails:rails@localhost:5433/rails_browser")).toBe(
    "rails_browser",
  );
  expect(maintenanceUrl("postgres://rails:rails@localhost:5433/rails_browser")).toBe(
    "postgres://rails:rails@localhost:5433/postgres",
  );
});
