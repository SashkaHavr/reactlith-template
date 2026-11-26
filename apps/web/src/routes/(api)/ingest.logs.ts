import { createFileRoute } from "@tanstack/react-router";
import { ByteSize, Effect, Result, Schema } from "effect";
import { HttpIncomingMessage, HttpServerRequest } from "effect/http";

const LogEvent = Schema.Record(Schema.String, Schema.Unknown).pipe(Schema.fromJsonString);

export const Route = createFileRoute("/(api)/ingest/logs")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await HttpServerRequest.fromWeb(request).text.pipe(
          Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.kibibytes(64)),
          Effect.flatMap(Schema.decodeEffect(LogEvent)),
          Effect.result,
          Effect.runPromise,
        );
        if (Result.isFailure(body)) {
          const error = body.failure;
          const tooLarge =
            error._tag === "HttpServerError" &&
            error.reason._tag === "RequestParseError" &&
            error.reason.reason === "BodyTooLarge";
          return Response.json(
            { error: tooLarge ? "log event too large" : "invalid log event" },
            { status: tooLarge ? 413 : 400 },
          );
        }
        // oxlint-disable-next-line no-console
        console.log(body.success);
        return new Response(null, { status: 204 });
      },
    },
  },
});
