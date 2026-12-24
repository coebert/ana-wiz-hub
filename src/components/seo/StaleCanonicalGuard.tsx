import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { removeStaleStaticCanonical } from "@/lib/seo/staleCanonical";

/** Drops the server-sent canonical once it no longer names the page on screen. */
export function StaleCanonicalGuard() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const reconcile = () => removeStaleStaticCanonical(document, pathname);
    reconcile();
    // Route pages may mount Helmet after a lazy import. Reconcile then too.
    const observer = new MutationObserver(reconcile);
    observer.observe(document.head, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["data-rh", "href", "content"],
    });
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}
