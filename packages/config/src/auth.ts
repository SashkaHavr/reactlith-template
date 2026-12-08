import { Config, Context, Effect, Layer, Option, Schema } from "effect";

export class AuthConfig extends Context.Service<AuthConfig>()("services/AuthConfig", {
  make: Effect.gen(function* () {
    const nodeEnv = yield* Config.schema(
      Schema.Union([Schema.Literal("development"), Schema.StringForLiteralAutocomplete]),
      "NODE_ENV",
    ).pipe(Config.option);

    return yield* Config.all({
      allowedHosts: Config.Array(Schema.NonEmptyString, ["BETTER", "AUTH", "ALLOWED", "HOSTS"]),
      ipAddressHeaders: Config.Array(Schema.NonEmptyString, [
        "BETTER",
        "AUTH",
        "IP",
        "ADDRESS",
        "HEADERS",
      ]).pipe(Config.option),
      secret:
        nodeEnv.valueOrUndefined === "development"
          ? Config.Redacted("BETTER_AUTH_SECRET").pipe(Config.option)
          : Config.Redacted("BETTER_AUTH_SECRET").pipe(Config.map(Option.some)),
      googleClientId: Config.NonEmptyString("GOOGLE_CLIENT_ID"),
      googleClientSecret: Config.Redacted("GOOGLE_CLIENT_SECRET"),
      googleEmulateUrl: Config.URL("GOOGLE_EMULATE_URL").pipe(Config.option),
    });
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
