import { join } from "node:path";
import boundaries from "eslint-plugin-boundaries";
import parser from "@typescript-eslint/parser";
import moduleImports from "./eslint-rules/module-imports.mjs";
import { discoverModules } from "./src/core/manifest/registry.mjs";

const registry = discoverModules(join(process.cwd(), "src/modules"));
if (!registry.ok) {
  throw new Error(registry.errors.map((entry) => entry.message).join("\n"));
}
const modules = registry.order;
const moduleLayers = [
  "public",
  "entities",
  "ports",
  "cases",
  "storage",
  "controllers",
  "di",
];
const layerPath = {
  public: (id) => `src/modules/${id}/public.ts`,
  entities: (id) => `src/modules/${id}/entities/**/*`,
  ports: (id) => `src/modules/${id}/application/repositories/**/*`,
  cases: (id) => `src/modules/${id}/application/use-cases/**/*`,
  storage: (id) => `src/modules/${id}/infrastructure/**/*`,
  controllers: (id) => `src/modules/${id}/interface-adapters/**/*`,
  di: (id) => `src/modules/${id}/di/**/*`,
};

const elements = [
  { type: "web", mode: "full", pattern: "app/**/*" },
  { type: "composition", mode: "full", pattern: "src/composition/**/*" },
  { type: "core", mode: "full", pattern: "src/core/**/*" },
  ...modules.flatMap((id) =>
    moduleLayers.map((layer) => ({
      type: `${id}-${layer}`,
      mode: "full",
      pattern: layerPath[layer](id),
    })),
  ),
];

const allowed = {
  web: ["web", "composition", "core"],
  composition: [
    "composition",
    "core",
    ...modules.flatMap((id) => moduleLayers.map((layer) => `${id}-${layer}`)),
  ],
  core: ["core"],
};
for (const id of modules) {
  allowed[`${id}-public`] = [
    `${id}-public`,
    `${id}-entities`,
    `${id}-ports`,
    `${id}-cases`,
    "core",
  ];
  allowed[`${id}-entities`] = [`${id}-entities`, "core"];
  allowed[`${id}-ports`] = [`${id}-entities`, `${id}-ports`, "core"];
  allowed[`${id}-cases`] = [`${id}-entities`, `${id}-ports`, "core"];
  allowed[`${id}-storage`] = [
    `${id}-storage`,
    `${id}-entities`,
    `${id}-ports`,
    "core",
  ];
  allowed[`${id}-controllers`] = [
    `${id}-controllers`,
    `${id}-cases`,
    `${id}-entities`,
    "core",
  ];
  allowed[`${id}-di`] = [
    `${id}-di`,
    `${id}-storage`,
    `${id}-controllers`,
    `${id}-cases`,
    `${id}-ports`,
    `${id}-entities`,
    "core",
  ];
}

const publicContracts = modules.map((id) => `${id}-public`);
for (const id of modules) {
  for (const layer of moduleLayers) {
    allowed[`${id}-${layer}`] = [
      ...allowed[`${id}-${layer}`],
      ...publicContracts.filter((contract) => contract !== `${id}-public`),
    ];
  }
}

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
    files: ["{app,src}/**/*.{ts,tsx,js,jsx}"],
    languageOptions: { parser },
    plugins: {
      boundaries,
      rails: { rules: { "module-imports": moduleImports } },
    },
    settings: {
      "import/resolver": { typescript: {} },
      "boundaries/elements": elements,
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
      "rails/module-imports": "error",
    },
  },
  {
    files: [
      "src/modules/*/entities/**/*.{ts,tsx,js,jsx}",
      "src/modules/*/application/**/*.{ts,tsx,js,jsx}",
    ],
    languageOptions: { parser },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?!\\.|@/src/)",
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
    files: ["src/modules/*/interface-adapters/**/*.{ts,tsx,js,jsx}"],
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
