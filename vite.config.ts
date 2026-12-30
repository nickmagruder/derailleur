import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // Order matters: the exact utils alias must come before the /lib/ prefix.
    alias: [
      { find: "@/lib/utils", replacement: path("./playground/utils.ts") },
      { find: /^@\/lib\//, replacement: path("./registry/lib/") },
      { find: /^@\/components\/ui\//, replacement: path("./registry/ui/") },
    ],
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [path("./tests/setup.ts")],
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
