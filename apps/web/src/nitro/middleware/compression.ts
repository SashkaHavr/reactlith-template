// oxlint-disable import/no-default-export
import { Duplex } from "node:stream";
import { constants, createBrotliCompress, createGzip } from "node:zlib";

import { Schema } from "effect";
import { defineMiddleware } from "nitro";

const isResponse = Schema.is(Schema.instanceOf(Response));

export default defineMiddleware(async ({ req }, next) => {
  const response = await next();
  if (
    req.method !== "GET" ||
    !isResponse(response) ||
    response.status !== 200 ||
    !response.body ||
    response.headers.has("Content-Encoding") ||
    !response.headers.get("Content-Type")?.includes("text/html")
  ) {
    return response;
  }

  const encoding = req.headers
    .get("Accept-Encoding")
    ?.split(",")
    .map((s) => s.trim())
    .find((s) => s === "br" || s === "gzip");

  const headers = new Headers(response.headers);
  headers.append("Vary", "Accept-Encoding");
  let body = response.body;
  if (encoding) {
    headers.set("Content-Encoding", encoding);
    headers.delete("Content-Length");
    const compressor =
      encoding === "br"
        ? createBrotliCompress({ flush: constants.BROTLI_OPERATION_FLUSH })
        : createGzip({ flush: constants.Z_SYNC_FLUSH });
    // Node and DOM stream declarations differ on BYOB reader types.
    const stream = Duplex.toWeb(compressor) as unknown as ReadableWritablePair<
      Uint8Array<ArrayBuffer>,
      Uint8Array<ArrayBuffer>
    >;
    body = body.pipeThrough(stream);
  }
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
});
