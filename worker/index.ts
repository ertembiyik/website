// INVARIANT: public/_headers must set `Vary: Accept` on both variants, or a cache serves Markdown to browsers.
import { negotiate } from "./negotiate";

export default {
  fetch: (request, env) => negotiate(request, env.ASSETS),
} satisfies ExportedHandler<Env>;
