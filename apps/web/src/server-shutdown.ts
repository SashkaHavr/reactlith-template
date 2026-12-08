// oxlint-disable import/no-default-export no-restricted-imports
import { definePlugin } from "nitro";

import { api, apiRuntime } from "~/server-resources";

export default definePlugin((nitro) => {
  nitro.hooks.hook("close", async () => {
    await apiRuntime.dispose();
    await api.dispose();
  });
});
