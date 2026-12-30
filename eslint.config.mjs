import boundaries from "eslint-plugin-boundaries";
import parser from "@typescript-eslint/parser";
import apiController from "./tools/eslint/api-controller.mjs";

export default [
  {
    files: ["app/**/*.{ts,tsx}", "src/**/*.{ts,tsx}", "di/**/*.{ts,tsx}", "tests/**/*.{ts,tsx}"],
    languageOptions: { parser },
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: {} },
      "boundaries/include": ["src/**/*", "app/**/*", "di/**/*"],
      "boundaries/elements": [
        { mode: "full", type: "web", pattern: "app/**/*" },
        {
          mode: "full",
          type: "controllers",
          pattern: "src/interface-adapters/controllers/**/*",
        },
        {
          mode: "full",
          type: "use-cases",
          pattern: "src/application/use-cases/**/*",
        },
        {
          mode: "full",
          type: "service-interfaces",
          pattern: "src/application/services/**/*",
        },
        {
          mode: "full",
          type: "repository-interfaces",
          pattern: "src/application/repositories/**/*",
        },
        { mode: "full", type: "entities", pattern: "src/entities/**/*" },
        {
          mode: "full",
          type: "seed",
          pattern: "src/infrastructure/seed/**/*",
        },
        {
          mode: "full",
          type: "infrastructure",
          pattern: "src/infrastructure/{repositories,services}/**/*",
        },
        { mode: "full", type: "di", pattern: "di/**/*" },
      ],
    },
    rules: {
      "boundaries/no-unknown": "error",
      "boundaries/no-unknown-files": "error",
      "boundaries/element-types": [
        "error",
        {
          default: "disallow",
          rules: [
            { from: "web", allow: ["web", "entities", "di"] },
            {
              from: "controllers",
              allow: [
                "entities",
                "service-interfaces",
                "repository-interfaces",
                "use-cases",
              ],
            },
            {
              from: "seed",
              allow: ["entities"],
            },
            {
              from: "infrastructure",
              allow: [
                "service-interfaces",
                "repository-interfaces",
                "entities",
                "seed",
              ],
            },
            {
              from: "use-cases",
              allow: ["entities", "service-interfaces", "repository-interfaces"],
            },
            { from: "service-interfaces", allow: ["entities"] },
            { from: "repository-interfaces", allow: ["entities"] },
            { from: "entities", allow: ["entities"] },
            {
              from: "di",
              allow: [
                "di",
                "controllers",
                "service-interfaces",
                "repository-interfaces",
                "use-cases",
                "infrastructure",
              ],
            },
          ],
        },
      ],
    },
  },
  {
    files: ["app/api/**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { rails: { rules: { "api-controller": apiController } } },
    rules: { "rails/api-controller": "error" },
  },
];
