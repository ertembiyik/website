const path = (location: URL | HTMLAnchorElement) => location.pathname.replace(/\/$/, "");

// INVARIANT: a view-transition-name may sit on one element only, or the transition is skipped; the index links an entry from several places.
let used: { path: string; scope: string | undefined } | undefined;
let leaving = "";

function linkTo(to: string) {
  const links = [...document.body.querySelectorAll<HTMLAnchorElement>("a[data-morph-scope]")].filter((link) => path(link) === to);
  return links.find((link) => used?.path === to && link.dataset.morphScope === used.scope) ?? links.at(-1);
}

function nameOnly(link: HTMLAnchorElement | undefined) {
  for (const el of document.body.querySelectorAll<HTMLElement>("[data-morph]")) {
    el.style.viewTransitionName = link?.contains(el) ? (el.dataset.morph ?? "") : "";
  }
}

// WORKAROUND: Vary: Accept keeps the browser's initial HTML apart from Astro's fetch cache.
let home: Document | undefined;
let homeExpires = 0;
function rememberHome(page: Document) {
  if (!import.meta.env.PROD || !page.querySelector("main.home")) return;
  const copy = page.cloneNode(true);
  if (!(copy instanceof Document)) return;
  delete copy.documentElement.dataset.intro;
  copy.querySelectorAll("noscript").forEach((node) => node.remove());
  home = copy;
  homeExpires = performance.now() + 300_000;
}

rememberHome(document);
const cachedHome = () => performance.now() < homeExpires ? home : undefined;

document.addEventListener("astro:before-preparation", (event) => {
  const cached = cachedHome();
  if (event.to.pathname === "/" && !event.to.search && !event.formData && cached) {
    event.loader = async () => {
      const copy = cached.cloneNode(true);
      if (copy instanceof Document) event.newDocument = copy;
    };
  }
  leaving = path(event.from);
  const clicked = event.sourceElement?.closest("a[data-morph-scope]");
  const link = clicked instanceof HTMLAnchorElement ? clicked : linkTo(path(event.to));
  if (link) used = { path: path(link), scope: link.dataset.morphScope };
  nameOnly(link);
});

// WORKAROUND: iPhone Safari paints under its bars, past a page snapshot, so there the live pages cross-fade instead.
const liveFade = CSS.supports("-webkit-touch-callout", "none");
let leavingPage: { element: HTMLElement; scroll: number } | undefined;

function keepLeavingPage() {
  const element = document.createElement("div");
  element.className = "page-leaving";
  element.inert = true;
  // INVARIANT: the copies left behind must drop their names, or they clash with the snapshots that travel.
  for (const el of document.body.querySelectorAll<HTMLElement>("[data-morph], .morph, .squircle")) {
    if (!el.style.viewTransitionName) continue;
    el.style.viewTransitionName = "";
    el.style.visibility = "hidden";
  }
  element.append(...document.body.childNodes);
  document.documentElement.append(element);
  leavingPage = { element, scroll: scrollY };
}

function crossFade({ element, scroll }: NonNullable<typeof leavingPage>) {
  element.style.top = `${scrollY - scroll}px`;
  element.addEventListener("animationend", () => element.remove(), { once: true });
  element.classList.add("is-fading");
  const { body } = document;
  body.classList.add("page-arriving");
  body.addEventListener("animationend", function settle(event) {
    if (event.target !== body) return;
    body.classList.remove("page-arriving");
    body.removeEventListener("animationend", settle);
  });
}

document.addEventListener("astro:after-swap", () => {
  if (leavingPage) crossFade(leavingPage);
  leavingPage = undefined;
  // INVARIANT: icons must decode before the view transition captures the new page, or they morph in late.
  for (const img of document.body.querySelectorAll<HTMLImageElement>(".squircle img")) {
    img.loading = "eager";
    img.decoding = "sync";
  }
  nameOnly(linkTo(leaving));
});

document.addEventListener(
  "click",
  (event) => {
    const back = event.target instanceof Element ? event.target.closest("a[data-back]") : null;
    if (!back || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const state: unknown = history.state;
    const routerPosition = typeof state === "object" && state !== null && "index" in state ? state.index : undefined;
    if (typeof routerPosition !== "number" || routerPosition === 0) return;
    event.preventDefault();
    history.back();
  },
  { capture: true },
);

// WORKAROUND: browsers morph a group's size on the main thread (60 fps cap on iPhone); a scale runs on the compositor.
const fromTopLeft = (transform: string, width: number, height: number) =>
  new DOMMatrix()
    .translate(width / 2, height / 2)
    .multiply(new DOMMatrix(transform === "none" ? undefined : transform))
    .translate(-width / 2, -height / 2);

function composite(transition: ViewTransition) {
  transition.ready.then(
    () => {
      const root = document.documentElement;
      for (const animation of document.getAnimations()) {
        const effect = animation.effect;
        if (!(effect instanceof KeyframeEffect)) continue;
        const { pseudoElement } = effect;
        if (!pseudoElement?.startsWith("::view-transition-group(")) continue;
        const [from] = effect.getKeyframes();
        if (typeof from?.width !== "string" || typeof from.height !== "string") continue;
        // WORKAROUND: WebKit leaves out a transform that is the identity.
        const fromTransform = typeof from.transform === "string" ? from.transform : "none";
        const { duration, delay } = effect.getTiming();
        animation.cancel();

        const to = getComputedStyle(root, pseudoElement);
        const fromWidth = Number.parseFloat(from.width);
        const toWidth = Number.parseFloat(to.width);
        if (!toWidth) continue;
        const start = fromTopLeft(fromTransform, fromWidth, Number.parseFloat(from.height)).scale(fromWidth / toWidth);
        const end = fromTopLeft(to.transform, toWidth, Number.parseFloat(to.height));
        if (start.toString() === end.toString()) continue;
        const scale = root.animate(
          [
            { transformOrigin: "0 0", transform: start.toString() },
            { transformOrigin: "0 0", transform: end.toString() },
          ],
          { pseudoElement, duration, delay, easing: from.easing, fill: "both" },
        );
        // INVARIANT: a filling animation outlives its transition and would land on the next group of this name.
        void transition.finished.finally(() => scale.cancel());
      }
    },
    () => {},
  );
}

// INVARIANT: prefetch with the router's own fetch(); <link rel="prefetch"> sends a navigation Accept, which `Vary: Accept` caches apart.
const prefetched = new Set<string>();
const visible = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting || !(target instanceof HTMLAnchorElement)) continue;
    visible.unobserve(target);
    const { pathname } = target;
    if ((pathname === "/" && cachedHome()) || prefetched.has(pathname)) continue;
    prefetched.add(pathname);
    // INVARIANT: the body must be read to the end, or the HTTP cache doesn't keep the response.
    fetch(pathname, { priority: "low" })
      .then((response) => response.blob())
      .catch(() => prefetched.delete(pathname));
  }
});

export const saveData = () =>
  "connection" in navigator &&
  typeof navigator.connection === "object" &&
  navigator.connection !== null &&
  "saveData" in navigator.connection &&
  navigator.connection.saveData === true;

document.addEventListener("astro:page-load", () => {
  visible.disconnect();
  if (saveData() || !navigator.onLine) return;
  for (const link of document.body.querySelectorAll<HTMLAnchorElement>("a[href^='/']:not([target])")) {
    if (link.pathname !== location.pathname) visible.observe(link);
  }
});

let finished: Promise<unknown> = Promise.resolve();

document.addEventListener("astro:before-swap", (event) => {
  if (event.to.pathname === "/" && !cachedHome()) rememberHome(event.newDocument);
  finished = event.viewTransition.finished.catch(() => {});
  composite(event.viewTransition);
  if (liveFade) keepLeavingPage();
});

/** Resolves when the current page's view transition has finished, at once after a full load. */
export const transitionEnd = () => finished;
