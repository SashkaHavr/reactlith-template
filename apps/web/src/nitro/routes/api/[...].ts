// oxlint-disable import/no-default-export
import { Clock, Duration, Effect, Schedule, SynchronizedRef } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";
import { defineHandler, proxyRequest } from "nitro/h3";

import { apiUrl, apiWakeupEnabled, apiWakeupIdleThreshold, publicUrl } from "../../config";

const idleThreshold = Duration.toNanosUnsafe(apiWakeupIdleThreshold);
const lastRequest = SynchronizedRef.makeUnsafe<bigint | undefined>(undefined);

const checkReadiness = HttpClient.get(new URL("/api/health/ready", apiUrl)).pipe(
  Effect.flatMap(HttpClientResponse.filterStatusOk),
  Effect.timeout("2 seconds"),
  Effect.retry(Schedule.spaced("50 millis")),
  Effect.timeout("10 seconds"),
  Effect.provide(FetchHttpClient.layer),
  Effect.ignore({ log: "Warn", message: "API readiness check failed; forwarding request" }),
);

// Concurrent requests wait for the same wake-up without serializing the proxy calls.
const wakeApiIfIdle = SynchronizedRef.updateEffect(
  lastRequest,
  Effect.fnUntraced(function* (previous) {
    const now = yield* Clock.monotonicTimeNanos;
    if (previous === undefined || now - previous >= idleThreshold) {
      yield* checkReadiness;
    }
    return now;
  }),
);

export default defineHandler(async (event) => {
  if (apiWakeupEnabled) await Effect.runPromise(wakeApiIfIdle);
  return proxyRequest(event, `${apiUrl.origin}${event.url.pathname}${event.url.search}`, {
    filterHeaders: ["forwarded"],
    headers: {
      "x-forwarded-host": publicUrl.host,
      "x-forwarded-proto": publicUrl.protocol.slice(0, -1),
    },
  });
});
