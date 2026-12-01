import { StartClient } from "@tanstack/react-start/client";
import { initLog, log } from "evlog/client";
import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";

initLog({
  service: "web-browser",
  minLevel: "error",
  transport: {
    enabled: true,
    endpoint: "/ingest/logs",
  },
});

window.addEventListener("error", (event) => {
  log.error({ error: event.error ?? event.message });
});

window.addEventListener("unhandledrejection", (event) => {
  log.error({ error: event.reason ?? "Unhandled promise rejection" });
});

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <StartClient />
    </StrictMode>,
    {
      onCaughtError: (error) => {
        log.error({ error });
      },
      onUncaughtError: (error) => {
        log.error({ error });
      },
      onRecoverableError: (error) => {
        log.error({ error });
      },
    },
  );
});
