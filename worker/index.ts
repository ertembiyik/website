// INVARIANT: wrangler.jsonc routes only page paths here, and public/_headers sets `Vary: Accept` on both variants.
import { negotiate } from "./negotiate";

export default {
  fetch: (request, env) => negotiate(request, env.ASSETS),
} satisfies ExportedHandler<Env>;
