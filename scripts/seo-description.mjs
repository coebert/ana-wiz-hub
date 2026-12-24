/**
 * Shared description-tag scanner for the prerender and strict SEO checker.
 * Operates on generated HTML head markup only; comment/script/style text is
 * not a meta tag. Attribute order, quoting, case and quoted > are supported.
 */
const token = /<!--[\s\S]*?-->|<(script|style|title|textarea|noscript)\b(?:"[^"]*"|'[^']*'|[^'">])*?>[\s\S]*?<\/\1\s*>|<meta(?=[\s/>])(?:"[^"]*"|'[^']*'|[^'">])*?>/gi;
export function metaAttribute(tag, attr) {
  for (const m of tag.slice(5, -1).matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+)))?/g)) {
    if (m[1].toLowerCase() === attr.toLowerCase()) return m[2] ?? m[3] ?? m[4] ?? "";
  }
  return null;
}
const isDescription = tag => /^<meta(?=[\s/>])/i.test(tag) && metaAttribute(tag, "name")?.toLowerCase() === "description";
export function descriptionTags(head) {
  return Array.from(head.matchAll(token), m => m[0]).filter(isDescription);
}
export function replaceHeadDescription(html, escapedDescription) {
  return html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, head => {
    let inserted = false;
    // Match Helmet's existing data-rh marker so hydration replaces, rather
    // than duplicates, the prerendered route-specific description.
    return head.replace(token, tag => {
      if (isDescription(tag)) return "";
      if (!inserted && /^<title(?=[\s>])/i.test(tag)) {
        inserted = true;
        return tag + '<meta data-rh="true" name="description" content="' + escapedDescription + '">';
      }
      return tag;
    });
  });
}
