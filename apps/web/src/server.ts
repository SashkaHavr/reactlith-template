// oxlint-disable import/no-default-export no-restricted-imports

import { Readable } from "node:stream";
import { constants, createBrotliCompress, createGzip } from "node:zlib";

import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { Option, Predicate } from "effect";
import { Headers as HttpHeaders, HttpTraceContext } from "effect/http";
import type { AuditableLogger } from "evlog";

import { paraglideMiddleware } from "@reactlith-template/intl/server";
import { api, authClient, apiRuntime } from "~/server-resources";

interface RequestContext {
  log: AuditableLogger | undefined;
  api: typeof api;
  apiRuntime: typeof apiRuntime;
  authClient: typeof authClient;
}

declare module "@tanstack/react-start" {
  interface Register {
    server: {
      requestContext: RequestContext;
    };
  }
}

function createCompressionTransform(encoding: "br" | "gzip") {
  switch (encoding) {
    case "br":
      return createBrotliCompress({ flush: constants.BROTLI_OPERATION_FLUSH });
    case "gzip":
      return createGzip({ flush: constants.Z_SYNC_FLUSH });
  }
}

function compressStream(request: Request, response: Response) {
  if (
    !response.body ||
    !response.headers.get("Content-Type")?.includes("text/html") ||
    response.status !== 200 ||
    request.method !== "GET"
  ) {
    return response;
  }
  const acceptEncoding = request.headers
    .get("Accept-Encoding")
    ?.split(",")
    .map((s) => s.trim());
  const encoding = acceptEncoding?.find((s) => s === "br" || s === "gzip");

  const headers = new Headers(response.headers);
  headers.append("Vary", "Accept-Encoding");
  if (!encoding) {
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  headers.set("Content-Encoding", encoding);
  return new Response(
    Readable.toWeb(
      Readable.fromWeb(response.body as never).pipe(createCompressionTransform(encoding)),
    ) as never,
    {
      status: response.status,
      statusText: response.statusText,
      headers,
    },
  );
}

export default createServerEntry({
  async fetch(request) {
    const log =
      Predicate.hasProperty("context")(request) && Predicate.hasProperty("log")(request.context)
        ? (request.context.log as AuditableLogger)
        : undefined;
    const requestId = request.headers.get("x-railway-request-id");
    const traceId = HttpTraceContext.fromHeaders(HttpHeaders.fromInput(request.headers)).pipe(
      Option.map((span) => span.traceId),
      Option.getOrUndefined,
    );
    log?.set({ requestId, traceId });
    const response = await paraglideMiddleware(request, async () =>
      handler.fetch(request, {
        context: { apiRuntime, log, authClient, api },
      }),
    );
    return compressStream(request, response);
  },
});
