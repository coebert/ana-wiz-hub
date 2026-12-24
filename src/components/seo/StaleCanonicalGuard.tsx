import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { removeStaleStaticCanonical } from "@/lib/seo/staleCanonical";

/** Reconciles server-sent canonical and competing fallback descriptions with Helmet. */
export function StaleCanonicalGuard() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const reconcile = () => removeStaleStaticCanonical(document, pathname);
    reconcile();
    // Route pages may mount Helmet after a lazy import. Reconcile then too.
    const observer = new MutationObserver(reconcile);
    observer.observe(document.head, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["data-rh", "href", "content", "name"],
    });
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}
