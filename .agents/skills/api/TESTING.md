# API feature tests

Test only outcomes specified by the subject's contract. Exclude middleware behavior and errors contributed by middleware.

- **Handlers (`layer.test.ts`):** Use file-local `TestApi` and `TestClient` classes. Build the client with `HttpApiTest.groups(TestApi, ["<group>"])` and provide dependencies in `TestClient.layerTest`.
- **Repositories (`repo.test.ts`):** Provide `Database` with `DatabaseTest`. Define small file-local `Effect.fn` seed helpers and seed each test's required records explicitly.
- **Services and handlers:** Define dependency mocks once at module scope with `vi.fn<typeof Service.Service.method>()`. Configure each mock in the test that uses it.

Use the named `layer` overload for shared dependencies and `it.effect(name, Effect.fn(function* () { ... }))` for each case. Separate these sections with blank lines:

1. Arrange fixtures, acquire the service or client, and configure mocks.
2. Act. Name a success `result`, or `<method>Result` when a lifecycle test has multiple results. Capture expected failures with `const error = yield* method.pipe(Effect.flip)`.
3. Assert the result or check `expect(error).toBeInstanceOf(ErrorClass)`.
