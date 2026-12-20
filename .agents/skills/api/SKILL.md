---
name: api
description: HTTP API contracts, domain errors, handlers, repositories, services, layers, and feature tests.
---

## Contract

Define one `<Feature>Api` group per feature with `HttpApiGroup` and `HttpApiEndpoint`. Keep its schemas and domain errors in the shared contract.

- Give every endpoint an explicit `success` schema. For void operations use `Schema.Null` and return `null` from the handler.
- Let schemas handle validation, coercion, transport encoding (e.g. `Schema.DateFromString`), and stripping undeclared fields. Keep business logic in handlers or services. Keep shared schema fragments private unless consumers need them.
- Model each expected domain 4xx as a `Schema.TaggedError` with a specific tag, structured context fields instead of `message` or `reason`, and `{ httpApiStatus: <status> }`. List every expected domain error in each affected endpoint's `error` option.
- Check middleware coverage for every changed endpoint. Group `.middleware(...)` applies only to endpoints already added.

## Implementation

Keep the implementation in `features/<feature>/`. Yield stable dependencies when constructing layers, repositories, and services. Resolve request context inside the operation.

- `layer.ts`: Export `<Feature>ApiLive` with `HttpApiBuilder.group(Api, "<group>", Effect.fn(...))`. Return `handlers.handleAll(...)` with an `Effect.fnUntraced` handler per endpoint. Call repositories directly for straightforward logic.
- `repo.ts`: Put all database queries in one `<Feature>Repo` per feature. Each `Effect.fnUntraced` method runs exactly one query. Select the required fields in the query and return the data unchanged.
- Services: Add services only for complex domain logic. A feature can have multiple services. Name each for its responsibility and pair `<name>.ts` with its own unit tests in `<name>.test.ts`. Use `Effect.fn` for methods.

Use `Context.Service` and `Layer.effect` for repositories and services. For race-sensitive writes, put the lock or other concurrency guard, check, and write in one `Database.transaction`. Repository calls inherit the transaction through Effect context. Preserve domain failures; convert unexpected database failures and broken invariants to defects with `Effect.orDie` or `Effect.die`.

## Tests

When writing or reviewing handler, repository, or service tests, follow [the API test conventions](TESTING.md).
