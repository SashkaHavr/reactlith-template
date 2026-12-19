// oxlint-disable import/no-default-export

import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { Option } from "effect";
import { Headers as HttpHeaders, HttpTraceContext } from "effect/http";
import { useNitroApp } from "nitro/app";
import type { NitroApp } from "nitro/types";

import { paraglideMiddleware } from "@reactlith-template/intl/server";

declare module "@tanstack/react-start" {
  interface Register {
    server: {
      requestContext: ReturnType<NitroApp["serverResources"]>;
    };
  }
}

export default createServerEntry({
  async fetch(request) {
    const context = useNitroApp().serverResources(request);
    if (context.log) {
      const requestId = request.headers.get("x-railway-request-id");
      if (requestId) context.log.set({ requestId });

      const span = HttpTraceContext.fromHeaders(HttpHeaders.fromInput(request.headers));
      if (Option.isSome(span)) context.log.set({ traceId: span.value.traceId });
    }

    return paraglideMiddleware(request, async () => handler.fetch(request, { context }));
  },
});
