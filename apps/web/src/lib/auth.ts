import { RegistryContext, useAtomSet, useAtomSuspense } from "@effect/atom-react";
import { useRouter } from "@tanstack/react-router";
import { Effect, Schema } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { useContext } from "react";

import type { createAuthClient } from "@reactlith-template/auth/client";

import { AppAtom } from "./atom";
import { authClientAtom, apiRuntimeAtom } from "./context";

function resolveSession(
  session: Awaited<ReturnType<ReturnType<typeof createAuthClient>["getSession"]>>,
) {
  if (session === null || session === undefined) {
    return {
      loggedIn: false as const,
    };
  }
  return {
    loggedIn: true as const,
    user: {
      id: session.user.id,
      email: session.user.email,
      role: session.user.role,
    },
  };
}

export const sessionAtom = Atom.make((get) => {
  const authClient = get(authClientAtom);
  return Effect.promise(async () => resolveSession(await authClient.getSession()));
}).pipe(
  AppAtom.serializable({
    key: "auth/session",
    schema: AsyncResult.Schema({
      success: Schema.Union([
        Schema.Struct({ loggedIn: Schema.Literal(false) }),
        Schema.Struct({
          loggedIn: Schema.Literal(true),
          user: Schema.Struct({
            id: Schema.String,
            email: Schema.String,
            role: Schema.String.pipe(Schema.NullishOr),
          }),
        }),
      ]),
    }),
  }),
  Atom.keepAlive,
  Atom.swr({
    staleTime: "5 minutes",
    revalidateOnFocus: true,
    focusSignal: Atom.windowFocusSignal,
  }),
);

export function useSession() {
  const session = useAtomSuspense(sessionAtom).value;
  if (!session.loggedIn) {
    throw new Error("User is not logged in");
  }
  return session;
}

const signoutAtom = Atom.fn((_, get) => {
  const authClient = get(authClientAtom);
  return Effect.promise(async () => {
    await authClient.signOut();
    await authClient.getSession({ query: { disableCookieCache: true } });
  });
});

export function useSignout() {
  const registry = useContext(RegistryContext);
  const signout = useAtomSet(signoutAtom, { mode: "promise" });
  const router = useRouter();

  return async () => {
    await signout();
    registry.reset();
    registry.set(apiRuntimeAtom, router.options.context.apiRuntime);
    registry.set(authClientAtom, router.options.context.authClient);
    registry.preloadedSerializable.clear();
    await router.invalidate();
  };
}

export const signInWithGoogleAtom = Atom.fn((googleEmulate: boolean, get) => {
  const authClient = get(authClientAtom);
  return Effect.promise(async () => {
    await authClient.signIn.social({
      provider: googleEmulate ? "google-emulate" : "google",
      callbackURL: window.location.href,
    });
  });
});
