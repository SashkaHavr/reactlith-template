import { Config, Context, Layer } from "effect";

export class NodeEnv extends Context.Service<NodeEnv>()("services/NodeEnv", {
  make: Config.Literals(["development", "production", "test"], "NODE_ENV"),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
