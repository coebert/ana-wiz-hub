/**
 * The server sends one static canonical per HTML file. When that file is the
 * fallback shell (or the visitor has since navigated or been redirected), the
 * static tag names a different page from the one on screen and competes with
 * the canonical the page itself sets. Remove it in that case only: a static
 * tag that matches the current page is the page's canonical and must stay.
 */
const normalise = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname) || "/";

export function isStaleCanonicalHref(href: string | null, pathname: string): boolean {
  if (!href) return false;
  let hrefPath: string;
  try {
    hrefPath = new URL(href, "https://anaesthesiacore.app").pathname;
  } catch {
    return false;
  }
  return normalise(hrefPath) !== normalise(pathname);
}

/** Once Helmet supplies a tag, it owns that field. Until then preserve a
 * matching static tag; remove stale fallback-shell metadata on navigation. */
export function removeStaleStaticCanonical(doc: Document, pathname: string): number {
  let removed = 0;
  const reconcile = (selector: string, attr: string) => {
    const tags = Array.from(doc.head.querySelectorAll(selector));
    const managed = tags.some(el => el.hasAttribute("data-rh"));
    for (const el of tags) {
      if (el.hasAttribute("data-rh")) continue;
      if (!managed && !isStaleCanonicalHref(el.getAttribute(attr), pathname)) continue;
      el.remove();
      removed++;
    }
  };
  reconcile('link[rel="canonical"]', "href");
  reconcile('meta[property="og:url"]', "content");
  // A platform may inject an unmanaged fallback description. Keep it until
  // Helmet has installed a non-empty route description; never delete Helmet tags.
  const descriptions = Array.from(doc.head.querySelectorAll('meta[name="description" i]'));
  if (descriptions.some(el => el.hasAttribute("data-rh") && el.getAttribute("content")?.trim())) {
    for (const el of descriptions) {
      if (el.hasAttribute("data-rh")) continue;
      el.remove();
      removed++;
    }
  }
  return removed;
}
