import { Effect } from "effect";
import type { TestProject } from "vite-plus/test/node";

import { createTestDBForDump } from "./packages/db/src/test-db";

export async function setup(project: TestProject) {
  return Effect.gen(function* () {
    const client = yield* createTestDBForDump();
    const dump = yield* Effect.promise(async () => client.dumpDataDir("none"));
    const buffer = yield* Effect.promise(async () => dump.arrayBuffer());
    project.provide("pgliteDump", buffer);
  }).pipe(Effect.scoped, Effect.runPromise);
}
