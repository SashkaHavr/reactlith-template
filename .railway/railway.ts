// oxlint-disable import/no-default-export
import { NodeServices } from "@effect/platform-node";
import { Config, Effect, Predicate, Redacted, Schema, Stream } from "effect";
import { SecureRandom } from "effect/crypto";
import { Hex } from "effect/encoding";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { defineRailway, image, postgres, preserve, project, service, volume } from "railway/iac";

const RAM_GB = 1_000_000_000 as const;
const STORAGE_5GB = 5000 as const;
const region = "europe-west4-drams3a" as const;

const RailwayConfig = Schema.Struct({
  resources: Schema.Array(
    Schema.Struct({
      address: Schema.String,
      variables: Schema.Record(Schema.String, Schema.Unknown).pipe(Schema.NullOr),
      source: Schema.Struct({
        repo: Schema.String.pipe(Schema.NullOr, Schema.optional),
        branch: Schema.String.pipe(Schema.NullOr, Schema.optional),
      }).pipe(Schema.NullOr),
    }),
  ),
});

const preserveOrGenerate = Effect.fnUntraced(function* (
  config: typeof RailwayConfig.Type,
  { service, variable }: { service: string; variable: string },
) {
  const resource = config.resources.find((resource) => resource.address === `service.${service}`);
  if (Predicate.hasProperty(variable)(resource?.variables ?? {})) {
    return preserve();
  }
  const random = yield* SecureRandom.SecureRandom;
  return Hex.encode(yield* random.randomBytes(32));
});

const preserveOrUsePreviewSecret = Effect.fn(function* (
  config: typeof RailwayConfig.Type,
  { service, variable }: { service: string; variable: string },
) {
  const preview = yield* Config.Boolean("PREVIEW").pipe(Config.withDefault(false));
  const resource = config.resources.find((resource) => resource.address === `service.${service}`);
  const value = resource?.variables?.[variable];
  if (!preview || (value !== null && value !== undefined && value !== "")) {
    return preserve();
  }
  const envName = `PREVIEW_${service.toUpperCase().replaceAll(/[^A-Z0-9]/g, "_")}_${variable}`;
  const fallback = yield* Config.Redacted(envName).pipe(Config.withDefault(Redacted.make("")));
  return Redacted.value(fallback) || preserve();
});

export default defineRailway(async () =>
  Effect.gen(function* () {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    const handle = yield* spawner.spawn(ChildProcess.make`railway config pull --json`);
    const { output, error } = yield* Effect.all(
      {
        output: handle.stdout.pipe(Stream.decodeText, Stream.mkString),
        error: handle.stderr.pipe(Stream.decodeText, Stream.mkString),
      },
      { concurrency: "unbounded" },
    );
    const exitCode = yield* handle.exitCode;
    if (exitCode !== 0) {
      return yield* Effect.die(`railway config pull failed: ${error.trim() || output.trim()}`);
    }
    const config = yield* RailwayConfig.pipe(
      Schema.fromJsonString,
      Schema.decodeUnknownEffect,
    )(output);
    const source = config.resources.find((resource) => resource.address === "service.web")?.source;
    const github = yield* Config.all({
      repo: Config.String("GITHUB_REPOSITORY").pipe(Config.withDefault("")),
      headRef: Config.String("GITHUB_HEAD_REF").pipe(Config.withDefault("")),
      refName: Config.String("GITHUB_REF_NAME").pipe(Config.withDefault("")),
    });

    const db = postgres("db", { region });
    db.networking = { tcpProxies: { "5432": {} } };

    const app = {
      source: {
        type: "github" as const,
        repo: github.repo || source?.repo,
        branch: github.headRef || github.refName || source?.branch,
        checkSuites: true,
      },
      replicas: { [region]: 1 },
      deploy: {
        limitOverride: { containers: { cpu: 2, memoryBytes: 2 * RAM_GB } },
        sleepApplication: true,
      },
      tracing: {
        autoInstrumentation: false,
        enabled: true,
      },
    };
    const api = service("api", {
      ...app,
      build: {
        builder: "DOCKERFILE",
        dockerfilePath: "/apps/api/Dockerfile",
      },
      healthcheckPath: "/api/health/ready",
      healthcheckTimeout: 10,
      env: {
        PORT: "3000",
        BETTER_AUTH_ALLOWED_HOSTS: "https://${{web.RAILWAY_PUBLIC_DOMAIN}}",
        BETTER_AUTH_IP_ADDRESS_HEADERS: "X-Real-IP",
        BETTER_AUTH_SECRET: yield* preserveOrGenerate(config, {
          service: "api",
          variable: "BETTER_AUTH_SECRET",
        }),
        DATABASE_URL: db.env.DATABASE_URL,
        GOOGLE_CLIENT_ID: yield* preserveOrUsePreviewSecret(config, {
          service: "api",
          variable: "GOOGLE_CLIENT_ID",
        }),
        GOOGLE_CLIENT_SECRET: yield* preserveOrUsePreviewSecret(config, {
          service: "api",
          variable: "GOOGLE_CLIENT_SECRET",
        }),
        GOOGLE_EMULATE_URL: yield* preserveOrUsePreviewSecret(config, {
          service: "api",
          variable: "GOOGLE_EMULATE_URL",
        }),
      },
    });

    const web = service("web", {
      ...app,
      build: {
        builder: "DOCKERFILE",
        dockerfilePath: "/apps/web/Dockerfile",
      },
      healthcheckPath: "/health",
      healthcheckTimeout: 10,
      env: {
        PUBLIC_URL: "https://${{RAILWAY_PUBLIC_DOMAIN}}",
        API_URL: "http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}",
        API_WAKEUP_ENABLED: String(app.deploy.sleepApplication),
        API_WAKEUP_IDLE_THRESHOLD: "9 minutes",
        PORT: "3000",
      },
    });

    const drizzleGatewayVolume = volume("drizzle-gateway-volume", {
      region,
      sizeMB: STORAGE_5GB,
    });
    const drizzleGateway = service("drizzle-gateway", {
      source: image("ghcr.io/drizzle-team/gateway:latest"),
      replicas: { [region]: 1 },
      healthcheck: "/health",
      deploy: {
        limitOverride: { containers: { cpu: 1, memoryBytes: RAM_GB } },
        sleepApplication: true,
      },
      volumeMounts: { "/app": drizzleGatewayVolume },
      env: {
        PORT: "4983",
        DATABASE_URL: db.env.DATABASE_URL,
        MASTERPASS: yield* preserveOrGenerate(config, {
          service: "drizzle-gateway",
          variable: "MASTERPASS",
        }),
      },
    });

    return project("reactlith-template", {
      resources: [db, web, api, drizzleGateway, drizzleGatewayVolume],
    });
  }).pipe(
    Effect.provide([NodeServices.layer, SecureRandom.layerWebCrypto]),
    Effect.scoped,
    Effect.runPromise,
  ),
);
