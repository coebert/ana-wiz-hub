/**
 * Alternate (non-canonical) public URLs and the page each one stands for.
 *
 * Two sources, both kept as the single place the app itself reads:
 *   - src/data/topicRedirects.ts   legacy topic aliases that render a
 *                                  client redirect to a merged topic
 *   - TOPIC_REDIRECTS in src/routes/topicRoutes.ts   <Navigate> redirects
 *
 * The sitemap must never list these, and their prerendered HTML must name
 * the target as canonical, so crawlers see one consistent signal instead of
 * a self-canonical (or the homepage canonical of the SPA fallback shell).
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { topicRedirects } from "../src/data/topicRedirects";

export interface SeoAlternate {
  /** The alternate URL path that stays reachable. */
  path: string;
  /** The canonical path it resolves to (no hash). */
  target: string;
}

export function parseNavigateRedirects(topicRoutesSrc: string): SeoAlternate[] {
  const block = topicRoutesSrc.match(/TOPIC_REDIRECTS[^=]*=\s*\[([\s\S]*?)\n\];/);
  if (!block) return [];
  return [...block[1].matchAll(/\[\s*"(\/[^"]+)"\s*,\s*"(\/[^"]+)"\s*\]/g)].map((m) => ({
    path: m[1],
    target: m[2].split("#")[0],
  }));
}

export function collectSeoAlternates(root = process.cwd()): SeoAlternate[] {
  const out = new Map<string, string>();
  for (const a of topicRedirects) out.set(a.path, a.target);
  const file = resolve(root, "src/routes/topicRoutes.ts");
  if (existsSync(file)) {
    for (const a of parseNavigateRedirects(readFileSync(file, "utf8"))) out.set(a.path, a.target);
  }
  // VoiceViva is an intentional re-export of the public sourced VivaHub,
  // which declares /viva as its canonical. Keep legacy query bookmarks usable.
  out.set("/viva/voice", "/viva");
  return [...out].map(([path, target]) => ({ path, target }));
}
