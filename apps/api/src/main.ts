import { createServer } from "node:http";

import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";

import { App } from "#/app";
import { ApiConfig } from "#/config";

const HttpServerLive = Layer.unwrap(
  Effect.gen(function* () {
    const { port } = yield* ApiConfig;
    return NodeHttpServer.layer(createServer, { port });
  }),
);

HttpRouter.serve(App, { disableLogger: true }).pipe(
  Layer.provide(HttpServerLive),
  Layer.provide(ApiConfig.layer),
  Layer.launch,
  NodeRuntime.runMain,
);
