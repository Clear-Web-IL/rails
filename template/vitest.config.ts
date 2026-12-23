import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@/ui": resolve(root, "app/_ui"),
      "@/content": resolve(root, "app/_content"),
      "@/utils": resolve(root, "app/_utils"),
      "@/src": resolve(root, "src"),
      "@": resolve(root, "app"),
    },
  },
});
