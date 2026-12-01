import { Effect, Layer, Predicate } from "effect";

import { GlobalMiddleware } from "@reactlith-template/api-contract/middleware/global";
import { StructuredLogger } from "@reactlith-template/services/structured-logger";

export const GlobalMiddlewareLive = Layer.effect(
  GlobalMiddleware,
  Effect.gen(function* () {
    const log = yield* StructuredLogger;
    const logError = Effect.fn(function* (error: unknown) {
      if (Predicate.isError(error)) {
        yield* log?.error(error.message !== "" ? error.message : (error.name ?? ""), {
          name: error.name,
          cause: error.cause,
          stack: error.stack,
        });
      }
    });

    return GlobalMiddleware.of((effect, { endpoint, group }) =>
      Effect.gen(function* () {
        yield* log?.set({
          rpc: { method: `${group.identifier}.${endpoint.identifier}` },
        });
        return yield* effect.pipe(Effect.tapError(logError), Effect.tapDefect(logError));
      }),
    );
  }),
);
