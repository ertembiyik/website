import { prefersMarkdown } from "./accept";

/** The one capability needed from the static-assets binding. */
export interface Assets {
  fetch(request: Request): Promise<Response>;
}

function twinOf(requestUrl: string): string {
  const url = new URL(requestUrl);
  url.pathname = url.pathname.endsWith("/") ? `${url.pathname}index.md` : `${url.pathname}/index.md`;
  return url.href;
}

/**
 * Content negotiation for agents. An HTML page requested with `Accept: text/markdown` is answered with its Markdown
 * twin, which Astro builds at <page>/index.md. Every other request is handed to static assets untouched. Neither path
 * copies headers or builds a new Response.
 */
export async function negotiate(request: Request, assets: Assets): Promise<Response> {
  const isRead = request.method === "GET" || request.method === "HEAD";
  const isTwin = new URL(request.url).pathname.endsWith(".md");
  if (!isRead || isTwin || !prefersMarkdown(request.headers.get("Accept"))) {
    return assets.fetch(request);
  }

  const twin = await assets.fetch(new Request(twinOf(request.url), request));
  const revalidated = twin.status === 304;
  return twin.ok || revalidated ? twin : assets.fetch(request);
}
