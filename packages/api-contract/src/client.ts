import type { HttpApiEndpoint } from "effect/http-api";
import { HttpApi } from "effect/http-api";

import { ConfigApi } from "#/features/config";
import { NumbersApi } from "#/features/numbers";
import { GlobalMiddleware } from "#/middleware/global";

export class Api extends HttpApi.make("api")
  .add(ConfigApi)
  .add(NumbersApi)
  .middleware(GlobalMiddleware)
  .prefix("/api") {}

type Groups = typeof Api.groups;
type Endpoints<Group extends keyof Groups> = Groups[Group]["endpoints"];

export type ApiInput = {
  [Group in keyof Groups]: {
    [Endpoint in keyof Endpoints<Group>]: HttpApiEndpoint.Request<Endpoints<Group>[Endpoint]>;
  };
};
