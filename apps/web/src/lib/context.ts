import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";
import { Option } from "effect";
import { Atom, AtomRegistry } from "effect/reactivity";

import { createAuthClient } from "@reactlith-template/auth/client";

import { createClientRuntime } from "./api";

function resourceAtom<A>(name: string) {
  return Atom.writable(
    (get) =>
      Option.getOrThrowWith(
        get.self<A>(),
        () => new Error(`Router resource "${name}" is not initialized`),
      ),
    (ctx, value: A) => ctx.setSelf(value),
  ).pipe(Atom.keepAlive);
}

export const apiRuntimeAtom = resourceAtom<ReturnType<typeof createClientRuntime>>("apiRuntime");
export const authClientAtom = resourceAtom<ReturnType<typeof createAuthClient>>("authClient");

const createRouterResources = createIsomorphicFn()
  .server(() => {
    const { apiRuntime, authClient } = getGlobalStartContext()!;
    return { apiRuntime, authClient };
  })
  .client(() => ({
    apiRuntime: createClientRuntime(),
    authClient: createAuthClient(),
  }));

export function createRouterContext() {
  const resources = createRouterResources();
  const registry = AtomRegistry.make({
    defaultIdleTTL: 5 * 60 * 1000,
    initialValues: [
      Atom.initialValue(apiRuntimeAtom, resources.apiRuntime),
      Atom.initialValue(authClientAtom, resources.authClient),
    ],
  });
  return { registry, ...resources };
}

export type RouterContext = ReturnType<typeof createRouterContext>;
