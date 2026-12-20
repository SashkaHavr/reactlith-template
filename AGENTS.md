- Always use `vp` as package manager and `vpr` task runner.
- Commands:

```sh
vp check --fix # Format + Lint + Typecheck
vp test # Vitest
vp exec x18n check # Validation of translation files
```

- When working with Effect code, ALWAYS read the installed sources in root or workspace-local `node_modules/effect/src/` and `node_modules/@effect/*/src/`, following symlinks as needed.
- Never create new unit test files unless explicitly requested.
- For integration testing, you can start a Compose stack with `vpr compose <name>` and stop it with `vpr compose:down <name>`.
- If `maple` is installed you can use `maple query` to query OTel traces
