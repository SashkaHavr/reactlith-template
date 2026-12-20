import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import evlog from "evlog/nitro/v3";
import { nitro } from "nitro/vite";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  build: {
    rolldownOptions: {
      checks: {
        moduleLevelDirective: false,
      },
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: lazyPlugins(() => [
    tailwindcss(),
    tanstackStart(),
    nitro({
      serverDir: "./src/nitro",
      output: { dir: "dist" },
      compressPublicAssets: { gzip: true, brotli: true },
      experimental: {
        asyncContext: true,
      },
      modules: [
        evlog({
          env: { service: "web-server" },
          exclude: ["/api/**"],
          sampling: {
            rates: {
              info: 0,
              warn: 0,
              debug: 0,
              error: 100,
            },
            keep: [{ status: 400 }, { duration: 500 }],
          },
          redact: false,
        }),
      ],
    }),
    react({ compiler: true }),
  ]),
});
