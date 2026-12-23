/// <reference types="vite/client" />

import geistCyrillicNormal from "@fontsource-variable/geist/files/geist-cyrillic-wght-normal.woff2?url";
import geistLatinNormal from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url";
import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { Effect } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { setIdentity, clearIdentity } from "evlog/client";
import { useEffect } from "react";
import type { ReactNode } from "react";

import { getLocale } from "@reactlith-template/intl/runtime";
import { getTheme, syncMetaThemeColor, ThemeScript, useSyncTheme } from "~/components/theme";
import { AnchoredToastProvider, ToastProvider } from "~/components/ui/toast";
import { sessionAtom } from "~/lib/auth";
import type { RouterContext } from "~/lib/context";
import { authConfigAtom } from "~/queries/config";

import indexCss from "../index.css?url";

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: async ({ context: { registry }, abortController, serverContext }) => {
    const [authConfig, session] = await Effect.runPromise(
      Effect.all(
        [
          AtomRegistry.getResult(registry, authConfigAtom),
          AtomRegistry.getResult(registry, sessionAtom),
        ],
        { concurrency: "unbounded" },
      ),
      { signal: abortController.signal },
    );

    if (session.loggedIn) {
      serverContext?.log?.set({ user: { id: session.user.id, role: session.user.role } });
    }

    return {
      session,
      authConfig,
      theme: getTheme(),
    };
  },
  head: () => ({
    meta: [
      {
        charSet: "utf8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      { name: "robots", content: "noindex, nofollow" },
      { title: "reactlith-template" },
    ],
    links: [
      ...[geistLatinNormal, ...(getLocale() === "uk" ? [geistCyrillicNormal] : [])].map((href) => ({
        rel: "preload",
        href,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      })),
      { rel: "stylesheet", href: indexCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  scripts: () => [{ children: `(${syncMetaThemeColor.toString()})()` }],
  shellComponent: RootShell,
  component: RouteComponent,
});

function RouteComponent() {
  useSetLogIdentity();
  useSyncTheme();

  return (
    <ToastProvider>
      <AnchoredToastProvider>
        <div className="isolate">
          <Outlet />
        </div>
      </AnchoredToastProvider>
    </ToastProvider>
  );
}

function useSetLogIdentity() {
  const session = Route.useRouteContext({
    select: (s) => s.session,
  });

  useEffect(() => {
    if (session.loggedIn) {
      setIdentity({ user: { id: session.user.id, role: session.user.role } });
    } else {
      clearIdentity();
    }
  }, [session]);
}

function RootShell({ children }: Readonly<{ children: ReactNode }>) {
  const theme = Route.useRouteContext({
    select: (s) => s.theme,
  });

  return (
    <html suppressHydrationWarning lang={getLocale()} className={theme}>
      <head>
        <HeadContent />
        <ThemeScript />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
