import { defineConfig } from "vitest/config"

// The package's own test config, so vitest does not pick up the website's
// configs at the repository root (they need the website's node_modules).
export default defineConfig({
  css: { postcss: {} }, // no PostCSS lookup in parent folders
  test: { include: ["src/**/*.test.ts"], environment: "node" },
})
