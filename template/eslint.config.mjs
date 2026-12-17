import boundaries from "eslint-plugin-boundaries";
import parser from "@typescript-eslint/parser";

const layers = {
  web: "app",
  di: "di",
  entities: "src/entities",
  ports: "src/application/repositories",
  cases: "src/application/use-cases",
  storage: "src/infrastructure",
  controllers: "src/interface-adapters/controllers",
};
const allowed = {
  web: ["web", "di", "entities"],
  di: ["di", "storage", "controllers", "ports", "cases", "entities"],
  entities: ["entities"],
  ports: ["entities", "ports"],
  cases: ["entities", "ports"],
  storage: ["entities", "ports"],
  controllers: ["entities", "cases"],
};
export default [
  {
    files: ["{app,di,src}/**/*.{ts,tsx,js,jsx}"],
    languageOptions: { parser },
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: {} },
      "boundaries/elements": Object.entries(layers).map(([type, path]) => ({
        type,
        mode: "full",
        pattern: path + "/**/*",
      })),
    },
    rules: {
      "boundaries/no-unknown": "error",
      "boundaries/no-unknown-files": "error",
      "boundaries/element-types": [
        "error",
        {
          default: "disallow",
          rules: Object.entries(allowed).map(([from, allow]) => ({
            from: [from],
            allow,
          })),
        },
      ],
    },
  },
  {
    files: ["src/{application,entities}/**/*.{ts,tsx,js,jsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^[^.]",
              message:
                "Core code imports only local domain and application files.",
            },
          ],
        },
      ],
    },
  },
];
