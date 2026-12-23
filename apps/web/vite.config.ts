import { fileURLToPath, URL } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// In development, /api requests are proxied to the API so cookies stay same-origin.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env["API_URL"] ?? "http://localhost:4000";

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
        "@hireloop/shared": fileURLToPath(
          new URL("../../packages/shared/src/index.ts", import.meta.url),
        ),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        "/api": {
          target: apiTarget,
          changeOrigin: false,
        },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        "/api": { target: apiTarget, changeOrigin: false },
      },
    },
    build: {
      target: "es2022",
      sourcemap: true,
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        onwarn(warning, warn) {
          if (
            warning.code === "INVALID_ANNOTATION" &&
            warning.id?.replaceAll("\\", "/").includes("/node_modules/zod/")
          ) {
            return;
          }
          warn(warning);
        },
        output: {
          manualChunks(id) {
            if (!id.includes("/node_modules/")) return;
            const packagePath = id.slice(id.lastIndexOf("/node_modules/") + 14);

            if (
              packagePath.startsWith("framer-motion/") ||
              packagePath.startsWith("motion-dom/") ||
              packagePath.startsWith("motion-utils/")
            ) {
              return "motion";
            }
            if (packagePath.startsWith("react-router")) return "router";
            if (packagePath.startsWith("zod/")) return "zod";
            if (packagePath.startsWith("@radix-ui/") || packagePath.startsWith("@floating-ui/")) {
              return "ui-vendor";
            }
            return "vendor";
          },
        },
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/tests/setup.ts"],
      css: false,
    },
  };
});
