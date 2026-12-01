import { PGlite } from "@electric-sql/pglite";
import { dataDir } from "@electric-sql/pglite-prepopulatedfs";
import { DrizzlePostgresClient } from "drizzle-orm/postgres/client/effect/pglite";
import { makeWithDefaults as makeWithDefaultsPgliteDrizzle } from "drizzle-orm/postgres/effect";
import { drizzle } from "drizzle-orm/postgres/pglite";
import { Effect, Layer } from "effect";
import { inject } from "vite-plus/test";

import { Database } from "./index";
import { relations, schema } from "./relations";

declare module "vitest" {
  export interface ProvidedContext {
    pgliteDump: ArrayBuffer;
  }
}

const DrizzlePostgresClientLive = DrizzlePostgresClient.layerFrom(
  Effect.gen(function* () {
    const client = yield* Effect.acquireRelease(
      Effect.sync(() => new PGlite({ loadDataDir: new Blob([inject("pgliteDump")]) })),
      (client) => Effect.promise(async () => client.close()),
    );
    yield* Effect.promise(async () => client.waitReady);
    return yield* DrizzlePostgresClient.make(client);
  }),
);

export const DatabaseTest = Layer.effect(
  Database,
  makeWithDefaultsPgliteDrizzle({ relations }),
).pipe(Layer.provide(DrizzlePostgresClientLive));

export const createTestDBForDump = Effect.fn("createTestDBForDump")(function* () {
  const { pushSchema } = yield* Effect.promise(async () => import("drizzle-kit/api-postgres"));
  const loadDataDir = yield* Effect.promise(async () => dataDir());
  const client = yield* Effect.acquireRelease(
    Effect.sync(() => new PGlite({ loadDataDir })),
    (client) => Effect.promise(async () => client.close()),
  );
  const db = yield* Effect.acquireRelease(
    Effect.sync(() => drizzle({ connection: client, relations })),
    (db) => Effect.promise(async () => db.$client.end()),
  );
  const { apply } = yield* Effect.promise(async () => pushSchema(schema, db));
  yield* Effect.promise(async () => apply());
  return client;
});
