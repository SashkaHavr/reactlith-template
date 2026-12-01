// oxlint-disable import/no-default-export

import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { Effect, Layer } from "effect";

export default Alchemy.Stack(
  "reactlith-template",
  {
    providers: Layer.empty,
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    // we'll add resources here next
  }),
);
