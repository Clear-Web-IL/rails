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
  storage: ["storage", "entities", "ports"],
  controllers: ["entities", "cases"],
};
const frameworkImport =
  "Keep Next.js and React out of controllers and core layers. Map HTTP in app routes.";
const httpGlobal =
  "Keep HTTP Request and Response out of domain and application code.";
const dynamicFramework = [
  {
    selector: "ImportExpression[source.value=/^(next|react)(\\/|$)/]",
    message: frameworkImport,
  },
  {
    selector:
      "ImportExpression[source.quasis.0.value.cooked=/^(next|react)(\\/|$)/]",
    message: frameworkImport,
  },
  {
    selector:
      "CallExpression[callee.name='require'][arguments.0.value=/^(next|react)(\\/|$)/]",
    message: frameworkImport,
  },
];
const httpUsage = [
  { selector: "Identifier[name='Request']", message: httpGlobal },
  { selector: "Identifier[name='Response']", message: httpGlobal },
  {
    selector:
      "MemberExpression[object.name=/^(globalThis|global|window)$/][property.name=/^(Request|Response)$/]",
    message: httpGlobal,
  },
];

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
    languageOptions: { parser },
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
      "no-restricted-syntax": ["error", ...dynamicFramework, ...httpUsage],
    },
  },
  {
    files: ["src/interface-adapters/controllers/**/*.{ts,tsx,js,jsx}"],
    languageOptions: { parser },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "next", message: frameworkImport },
            { name: "react", message: frameworkImport },
            { name: "react-dom", message: frameworkImport },
          ],
          patterns: [
            {
              group: ["next/*", "react-dom/*"],
              message: frameworkImport,
            },
          ],
        },
      ],
      "no-restricted-syntax": ["error", ...dynamicFramework],
    },
  },
];
