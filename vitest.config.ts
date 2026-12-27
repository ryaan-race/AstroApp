import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  resolve: { alias: { "@messages": path("./messages"), "@": path("./src") } },
  test: { include: ["tests/*.test.ts"] },
});
