import { Context, Effect, Layer, Option } from "effect";
import type { AuditableLogger } from "evlog";
import { EvlogLogger } from "evlog/effect";
import { flattenRecord } from "evlog/toolkit";

const getLogger = Effect.serviceOption(EvlogLogger).pipe(Effect.map(Option.getOrUndefined));
type LogContext = Parameters<AuditableLogger["set"]>[0];

export class StructuredLogger extends Context.Service<StructuredLogger>()(
  "services/StructuredLogger",
  {
    make: Effect.succeed({
      set: Effect.fnUntraced(function* (context: LogContext) {
        const log = yield* getLogger;

        yield* Effect.sync(() => log?.set(context));
        yield* Effect.annotateCurrentSpan(flattenRecord(context));
      }),
      fatal: Effect.fnUntraced(function* (message: string, context: LogContext) {
        const log = yield* getLogger;

        yield* Effect.logFatal(message).pipe(Effect.annotateLogs(flattenRecord(context)));
        yield* Effect.sync(() => log?.fatal(message, context));
      }),
      error: Effect.fnUntraced(function* (message: string, context: LogContext) {
        const log = yield* getLogger;

        yield* Effect.logError(message).pipe(Effect.annotateLogs(flattenRecord(context)));
        yield* Effect.sync(() => log?.error(message, context));
      }),
      warn: Effect.fnUntraced(function* (message: string, context: LogContext) {
        const log = yield* getLogger;

        yield* Effect.logWarning(message).pipe(Effect.annotateLogs(flattenRecord(context)));
        yield* Effect.sync(() => log?.warn(message, context));
      }),
      info: Effect.fnUntraced(function* (message: string, context: LogContext) {
        const log = yield* getLogger;

        yield* Effect.logInfo(message).pipe(Effect.annotateLogs(flattenRecord(context)));
        yield* Effect.sync(() => log?.info(message, context));
      }),
      debug: Effect.fnUntraced(function* (message: string, context: LogContext) {
        const log = yield* getLogger;

        yield* Effect.logDebug(message).pipe(Effect.annotateLogs(flattenRecord(context)));
        yield* Effect.sync(() => log?.debug(message, context));
      }),
      trace: Effect.fnUntraced(function* (message: string, context: LogContext) {
        const log = yield* getLogger;

        yield* Effect.logTrace(message).pipe(Effect.annotateLogs(flattenRecord(context)));
        yield* Effect.sync(() => log?.trace(message, context));
      }),
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make);
}
