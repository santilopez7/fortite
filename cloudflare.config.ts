import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "fortite",
    entrypoint: "./src/index.ts",
    compatibilityDate: "2026-12-22",
    exports: {
      GameRoom: {
        type: "durable-object",
        storage: "sqlite",
      },
    },
    env: {
      GAME_ROOM: bindings.durableObject({
        exportName: "GameRoom",
      }),
    },
    assets: {
      not_found_handling: "single-page-application",
    },
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
});
