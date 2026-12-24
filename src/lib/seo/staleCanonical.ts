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

/** Removes static (non-Helmet) canonical and og:url tags that name another page. */
export function removeStaleStaticCanonical(doc: Document, pathname: string): number {
  let removed = 0;
  const stale = (el: Element, attr: string) => {
    if (el.hasAttribute("data-rh")) return;
    if (!isStaleCanonicalHref(el.getAttribute(attr), pathname)) return;
    el.remove();
    removed++;
  };
  doc.head.querySelectorAll('link[rel="canonical"]').forEach((el) => stale(el, "href"));
  doc.head.querySelectorAll('meta[property="og:url"]').forEach((el) => stale(el, "content"));
  return removed;
}
