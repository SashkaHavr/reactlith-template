---
name: react
description: React components, routes and loaders, forms, query and mutation atoms, and localized UI text.
---

## Components and routes

- Check `components/ui/` before creating a component. Compose triggers with `render`, e.g. `<DialogTrigger render={<Button />}>…</DialogTrigger>`.
- Keep route-specific UI and utilities in `routes/<route>/-/`. Put components shared across routes in `components/`.
- For nested routes, create `routes/<route>/` with `route.tsx` for the layout and `index.tsx` for the index.
- Use `Link`, `useNavigate`, or the shared `LinkButton` for internal navigation.
- Use `cn(...)` only for conditional classes. Keep static classes in a single string.
- Let React Compiler handle routine memoization. Reserve `useMemo` and `useCallback` for cases that require explicit memoization.
- Use localized messages for all user-facing text. Update every source locale and leave generated files untouched.

## Forms

Use `useAppForm` and the shared form components. Wrap `FormForm` in `form.AppForm`. Put each `FormField` inside `form.AppField` with its label, input, and error. Submit with `FormSubmitButton`.

Reuse API contract schemas in `validators.onSubmit` via `Schema.toStandardSchemaV1`. When field values need conversion, compose the conversion with the contract schema and decode the submitted `value` before calling the mutation.

## Queries and mutations

Group query and mutation atoms by feature in `queries/`. Derive mutation inputs from the API contract. After a write, update or refresh every affected list and detail atom.

Preload through the route's atom registry and pass the loader's abort signal to the request. Read the same atom with `useAtomSuspense` in the component.
