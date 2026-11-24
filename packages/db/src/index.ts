import { drizzle } from "drizzle-orm/postgres";
import {
  makeWithDefaults as makeWithDefaultsPgDrizzle,
  DrizzlePostgresClient,
} from "drizzle-orm/postgres/effect";
import { Context, Effect, Layer } from "effect";

import { DBConfig } from "@reactlith-template/config/db";

import { relations, schema } from "./relations";

const DrizzlePostgresClientLive = Layer.unwrap(
  Effect.gen(function* () {
    const config = yield* DBConfig;
    return DrizzlePostgresClient.layer({ url: config.databaseUrl });
  }),
).pipe(Layer.provide(DBConfig.layer));

export class DrizzlePostgres extends Context.Service<DrizzlePostgres>()("db/DrizzlePostgres", {
  make: Effect.gen(function* () {
    const client = yield* DrizzlePostgresClient.DrizzlePostgresClient;
    return drizzle({ client: client.pool, relations });
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(
    Layer.provide(DrizzlePostgresClientLive),
  );
  static readonly layerWithoutDependencies = Layer.effect(this, this.make);
}

export class Database extends Context.Service<Database>()("db/Database", {
  make: makeWithDefaultsPgDrizzle({ relations }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(
    Layer.provide(DrizzlePostgresClientLive),
  );
  static readonly layerWithoutDependencies = Layer.effect(this, this.make);
}

export { relations, schema };
