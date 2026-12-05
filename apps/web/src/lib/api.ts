import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";
import { Context, Layer, ManagedRuntime } from "effect";
import { FetchHttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import { OtlpSerialization, OtlpTracer } from "effect/observability";
import { Atom } from "effect/reactivity";

import { Api } from "@reactlith-template/api-contract";

export class ApiClient extends Context.Service<ApiClient>()("web/ApiClient", {
  make: HttpApiClient.make(Api),
}) {
  static readonly layer = Layer.effect(this, this.make);
}

function createClientRuntime() {
  return ManagedRuntime.make(
    ApiClient.layer.pipe(
      Layer.provideMerge(
        OtlpTracer.layer({
          url: "/api/ingest/v1/traces",
          resource: { serviceName: "reactlith-template-web-browser" },
        }).pipe(Layer.provide(OtlpSerialization.layerJson)),
      ),
      Layer.provideMerge(FetchHttpClient.layer),
    ),
  );
}

let clientRuntime: ReturnType<typeof createClientRuntime> | undefined;

export const getRuntime = createIsomorphicFn()
  .server(() => getGlobalStartContext()!.runtime)
  .client(() => (clientRuntime ??= createClientRuntime()));

export const apiRuntime = Atom.runtime(() => Layer.effectContext(getRuntime().contextEffect));
