// oxlint-disable import/no-default-export
import { getRequest } from "@tanstack/react-start/server";
import { Layer, ManagedRuntime } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import type { AuditableLogger } from "evlog";
import { definePlugin } from "nitro";
import { serverFetch } from "nitro/app";
import type { NitroApp } from "nitro/types";

import { Api } from "@reactlith-template/api-contract";
import { createAuthClient } from "@reactlith-template/auth/client";
import { ApiClient } from "~/lib/api";

import { publicUrl } from "../config";

declare module "nitro/types" {
  interface NitroApp {
    serverResources: ReturnType<typeof createServerResources>;
  }
}

const ssrFetch: typeof fetch = async (input, init) => {
  const request = new Request(typeof input === "string" ? new URL(input, publicUrl) : input, init);
  const incoming = getRequest().headers;
  for (const name of [
    "cookie",
    "authorization",
    "user-agent",
    "accept-language",
    "traceparent",
    "tracestate",
    "x-railway-request-id",
    "x-real-ip",
    "x-forwarded-for",
  ]) {
    const value = incoming.get(name);
    if (value && !request.headers.has(name)) request.headers.set(name, value);
  }
  return serverFetch(request);
};

function createServerResources(hooks: NonNullable<NitroApp["hooks"]>) {
  const authClient = createAuthClient({
    baseURL: publicUrl.href,
    customFetchImpl: ssrFetch,
  });

  const apiRuntime = ManagedRuntime.make(
    Layer.effect(ApiClient, HttpApiClient.make(Api, { baseUrl: publicUrl })).pipe(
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
    apiRuntime,
    authClient,
    log: request.context?.log,
  });
}

export default definePlugin((nitro) => {
  nitro.serverResources = createServerResources(nitro.hooks);
});
