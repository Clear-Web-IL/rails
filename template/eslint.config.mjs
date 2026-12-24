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

const featureDeps = new Map(
  registry.manifests.map((manifest) => [manifest.id, manifest.dependencies]),
);

const elements = [
  { type: "web-route", mode: "full", pattern: "app/(site)/**/*" },
  { type: "web-route", mode: "full", pattern: "app/(customer)/**/*" },
  { type: "web-route", mode: "full", pattern: "app/(staff)/**/*" },
  { type: "web-route", mode: "full", pattern: "app/layout.tsx" },
  { type: "web-route", mode: "full", pattern: "app/sitemap.ts" },
  { type: "web-route", mode: "full", pattern: "app/robots.ts" },
  { type: "web-api", mode: "full", pattern: "app/api/**/*" },
  { type: "web-route", mode: "full", pattern: "app/**/*" },
  { type: "frontend-shared", mode: "full", pattern: "src/frontend/components/**/*" },
  { type: "frontend-shared", mode: "full", pattern: "src/frontend/hooks/**/*" },
  { type: "frontend-shared", mode: "full", pattern: "src/frontend/providers/**/*" },
  { type: "frontend-shared", mode: "full", pattern: "src/frontend/lib/**/*" },
  { type: "frontend-shared", mode: "full", pattern: "src/frontend/config/**/*" },
  { type: "frontend-shared", mode: "full", pattern: "src/frontend/styles/**/*" },
  { type: "frontend-i18n", mode: "full", pattern: "src/frontend/i18n/**/*" },
  { type: "frontend-i18n", mode: "full", pattern: "src/frontend/website/messages/**/*" },
  { type: "frontend-website", mode: "full", pattern: "src/frontend/website/**/*" },
  { type: "frontend-composition", mode: "full", pattern: "src/frontend/composition/**/*" },
  ...modules.flatMap((id) => [
    {
      type: `frontend-${id}-public`,
      mode: "full",
      pattern: `src/frontend/features/${id}/public.ts`,
    },
    {
      type: `frontend-${id}-messages`,
      mode: "full",
      pattern: `src/frontend/features/${id}/messages/**/*`,
    },
    {
      type: `frontend-${id}`,
      mode: "full",
      pattern: `src/frontend/features/${id}/**/*`,
    },
  ]),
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

const frontendPublic = modules.map((id) => `frontend-${id}-public`);
const allowed = {
  "web-route": [
    "web-route",
    "frontend-website",
    "frontend-shared",
    "frontend-composition",
    "frontend-i18n",
    ...frontendPublic,
  ],
  "web-api": ["web-api", "composition", "core"],
  "frontend-shared": ["frontend-shared", "frontend-i18n"],
  "frontend-i18n": ["frontend-i18n", "frontend-composition"],
  "frontend-website": [
    "frontend-website",
    "frontend-shared",
    "frontend-i18n",
    "frontend-composition",
    ...frontendPublic,
  ],
  "frontend-composition": [
    "frontend-composition",
    "frontend-website",
    "frontend-shared",
    "frontend-i18n",
    ...frontendPublic,
    ...modules.map((id) => `frontend-${id}-messages`),
  ],
  composition: [
    "composition",
    "core",
    ...modules.flatMap((id) => moduleLayers.map((layer) => `${id}-${layer}`)),
  ],
  core: ["core"],
};

for (const id of modules) {
  const declared = featureDeps.get(id) ?? [];
  allowed[`frontend-${id}-public`] = [
    `frontend-${id}-public`,
    `frontend-${id}-messages`,
    `frontend-${id}`,
    "frontend-shared",
    "frontend-i18n",
    ...declared.map((dep) => `frontend-${dep}-public`),
  ];
  allowed[`frontend-${id}`] = [
    `frontend-${id}`,
    `frontend-${id}-public`,
    `frontend-${id}-messages`,
    "frontend-shared",
    "frontend-i18n",
    ...declared.map((dep) => `frontend-${dep}-public`),
  ];
  allowed[`frontend-${id}-messages`] = [`frontend-${id}-messages`];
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
