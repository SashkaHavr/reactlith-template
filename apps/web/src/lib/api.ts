import { Context, Layer, ManagedRuntime } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import { Atom } from "effect/reactivity";

import { Api } from "@reactlith-template/api-contract";

import { apiRuntimeAtom } from "./context";

export class ApiClient extends Context.Service<ApiClient>()("web/ApiClient", {
  make: HttpApiClient.make(Api),
}) {
  static readonly layer = Layer.effect(this, this.make);
}

export function createClientRuntime() {
  return ManagedRuntime.make(
    ApiClient.layer.pipe(
      Layer.provideMerge(FetchHttpClient.layer),
      Layer.provideMerge(Layer.succeed(HttpClient.TracerDisabledWhen, () => true)),
    ),
  );
}

export const apiRuntime = Atom.runtime((get) =>
  Layer.effectContext(get(apiRuntimeAtom).contextEffect),
);
