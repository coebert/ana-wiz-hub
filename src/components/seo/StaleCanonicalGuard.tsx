import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { removeStaleStaticCanonical } from "@/lib/seo/staleCanonical";

/** Drops the server-sent canonical once it no longer names the page on screen. */
export function StaleCanonicalGuard() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    removeStaleStaticCanonical(document, pathname);
  }, [pathname]);
  return null;
}
