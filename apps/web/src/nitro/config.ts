import { Config, Duration, Effect } from "effect";

export const publicUrl = Effect.runSync(Config.URL("PUBLIC_URL"));
export const apiUrl = Effect.runSync(Config.URL("API_URL"));
export const apiWakeupEnabled = Effect.runSync(
  Config.Boolean("API_WAKEUP_ENABLED").pipe(Config.withDefault(false)),
);
export const apiWakeupIdleThreshold = Effect.runSync(
  Config.Duration("API_WAKEUP_IDLE_THRESHOLD").pipe(Config.withDefault(Duration.minutes(9))),
);
