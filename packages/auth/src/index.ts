import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { admin, genericOAuth } from "better-auth/plugins";
import { Context, Effect, Layer, Option, Redacted } from "effect";

import { ac, roles } from "#/permissions";
import { AuthConfig } from "@reactlith-template/config/auth";
import { DrizzlePostgres, schema } from "@reactlith-template/db";

export class BetterAuth extends Context.Service<BetterAuth>()("auth/BetterAuth", {
  make: Effect.gen(function* () {
    const db = yield* DrizzlePostgres;
    const config = yield* AuthConfig;
    const googleEmulateUrl = config.googleEmulateUrl.valueOrUndefined;
    const ipAddressHeaders = config.ipAddressHeaders.valueOrUndefined;

    return betterAuth({
      basePath: "/api/auth",
      baseURL: {
        allowedHosts: [...config.allowedHosts],
      },
      secret: Option.isSome(config.secret) ? Redacted.value(config.secret.value) : undefined,
      session: {
        cookieCache: {
          enabled: true,
          // 5 minutes
          maxAge: 5 * 60,
        },
        // 1 year
        expiresIn: 60 * 60 * 24 * 365,
      },
      database: drizzleAdapter(db, {
        provider: "pg",
        schema,
      }),
      plugins: [
        admin({ ac, roles }),
        ...(googleEmulateUrl
          ? [
              genericOAuth({
                config: [
                  {
                    providerId: "google-emulate",
                    clientId: config.googleClientId,
                    clientSecret: Redacted.value(config.googleClientSecret),
                    authorizationUrl: new URL("/o/oauth2/v2/auth", googleEmulateUrl).href,
                    tokenUrl: new URL(
                      "/oauth2/token",
                      config.googleEmulateInternalUrl.valueOrUndefined ?? googleEmulateUrl,
                    ).href,
                  },
                ],
              }),
            ]
          : []),
      ],
      advanced: {
        trustedProxyHeaders: true,
        database: {
          generateId: false,
        },
        ipAddress: {
          ipAddressHeaders: ipAddressHeaders ? [...ipAddressHeaders] : undefined,
        },
      },
      socialProviders: {
        google: {
          clientId: config.googleClientId,
          clientSecret: Redacted.value(config.googleClientSecret),
          enabled: googleEmulateUrl === undefined,
        },
      },
    });
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(
    Layer.provide(AuthConfig.layer),
    Layer.provideMerge(DrizzlePostgres.layer),
  );
  static readonly layerWithoutDependencies = Layer.effect(this, this.make);
}

export type SessionType = BetterAuth["Service"]["$Infer"]["Session"];

export type AuthPermissions = {
  [K in keyof typeof ac.statements]?: Array<(typeof ac.statements)[K][number]>;
};
