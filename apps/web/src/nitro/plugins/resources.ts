// oxlint-disable import/no-default-export
import { getRequest } from "@tanstack/react-start/server";
import { Config, Effect, Layer, ManagedRuntime } from "effect";
import { FetchHttpClient, HttpClient, HttpRouter } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import type { AuditableLogger } from "evlog";
import { definePlugin } from "nitro";
import { serverFetch } from "nitro/app";
import type { NitroApp } from "nitro/types";

import { Api } from "@reactlith-template/api-contract";
import { App } from "@reactlith-template/api/src/app.ts";
import { createAuthClient } from "@reactlith-template/auth/client";
import { ApiClient } from "~/lib/api";

declare module "nitro/types" {
  interface NitroApp {
    serverResources: Awaited<ReturnType<typeof createServerResources>>;
  }
}

async function createServerResources(hooks: NonNullable<NitroApp["hooks"]>) {
  const baseUrl = Effect.runSync(Config.URL("PUBLIC_URL"));
  const api = HttpRouter.toWebHandler(App, { disableLogger: true });
  hooks.hook("close", api.dispose);
  await api.ready();

  const ssrFetch: typeof fetch = async (input, init) => {
    const request = new Request(typeof input === "string" ? new URL(input, baseUrl) : input, init);
    const headers = new Headers(getRequest().headers);
    for (const [key, value] of request.headers.entries()) {
      headers.set(key, value);
    }
    return serverFetch(new Request(request, { headers }));
  };

  const authClient = createAuthClient({
    baseURL: baseUrl.href,
    customFetchImpl: ssrFetch,
  });

  const apiRuntime = ManagedRuntime.make(
    Layer.effect(ApiClient, HttpApiClient.make(Api, { baseUrl })).pipe(
      Layer.provideMerge(
        Layer.fresh(FetchHttpClient.layer).pipe(
          Layer.provide(Layer.succeed(FetchHttpClient.Fetch, ssrFetch)),
        ),
      ),
      Layer.provideMerge(Layer.succeed(HttpClient.TracerDisabledWhen, () => true)),
    ),
  );
  hooks.hook("close", apiRuntime.dispose);

  return (request: Request & { context?: { log?: AuditableLogger } }) => ({
    apiHandler: api.handler,
    apiRuntime,
    authClient,
    log: request.context?.log,
  });
}

export default definePlugin(async (nitro) => {
  nitro.serverResources = await createServerResources(nitro.hooks);
});
