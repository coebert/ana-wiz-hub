import { describe, it, expect } from "vitest";
import { parseIcuDoseAge } from "@/lib/icuDoseBookmark";
import { drugSlug } from "@/lib/caseDoseReferences";
import { removeStaleStaticCanonical } from "@/lib/seo/staleCanonical";
import { readFileSync } from "node:fs";
import { topicRedirects } from "@/data/topicRedirects";

describe("canonical and bookmark regression (24 December)", () => {
  it.each(["child", "paediatric", "pediatric", "Child"])("maps %s to the child tab", age => {
    expect(parseIcuDoseAge(age)).toBe("paediatric");
  });
  it.each([["adult","adult"],["neonate","neonatal"],["neonatal","neonatal"]])("maps %s", (age, expected) => {
    expect(parseIcuDoseAge(age)).toBe(expected);
  });
  it("does not reinterpret unsupported age", () => expect(parseIcuDoseAge("unknown")).toBeUndefined());
  it.each(["Vancomycin", "Phenytoin", "Enoxaparin", "Dobutamine", "Mivacurium", "Rocuronium", "Alfentanil", "Methadone", "levetiracetam"])("normalises bookmark drug %s", drug => {
    expect(drugSlug(drug)).toBe(drug.toLowerCase());
  });
  function documentWithTags(staticPath: string, managedPath?: string) {
    const doc = document.implementation.createHTMLDocument("test");
    const add = (path:string, managed:boolean) => {
      const canonical=doc.createElement("link");
      canonical.rel="canonical"; canonical.href="https://anaesthesiacore.app"+path;
      const og=doc.createElement("meta"); og.setAttribute("property","og:url"); og.content=canonical.href;
      if(managed){canonical.setAttribute("data-rh","true");og.setAttribute("data-rh","true");}
      doc.head.append(canonical,og);
    };
    add(staticPath,false);if(managedPath)add(managedPath,true);return doc;
  }
  it.each([["/intensive-care/drug-doses","/intensive-care/drug-doses"],["/intensive-care/icu-cost-by-country","/intensive-care/icu-costs"]])("removes static duplicate or stale tag %s", (oldPath,path) => {
    const doc=documentWithTags(oldPath,path);
    expect(removeStaleStaticCanonical(doc,path)).toBe(2);
    expect([...doc.head.querySelectorAll('link[rel="canonical"]')].map(el=>el.getAttribute("href"))).toEqual(["https://anaesthesiacore.app"+path]);
    expect(doc.head.querySelectorAll('meta[property="og:url"]')).toHaveLength(1);
    expect(removeStaleStaticCanonical(doc,path)).toBe(0);
  });
  it("retains a correct static tag until Helmet takes ownership", () => {
    const doc=documentWithTags("/physics/gas-laws");
    expect(removeStaleStaticCanonical(doc,"/physics/gas-laws")).toBe(0);
    expect(doc.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  });
  it("preserves an unmanaged description until a non-empty Helmet description exists", () => {
    const doc = document.implementation.createHTMLDocument("test");
    const add = (content: string, managed: boolean) => {
      const el = doc.createElement("meta");
      el.name = "description"; el.content = content;
      if (managed) el.setAttribute("data-rh", "true");
      doc.head.append(el); return el;
    };
    const fallback = add("fallback", false);
    expect(removeStaleStaticCanonical(doc, "/physics/gas-laws")).toBe(0);
    const route = add("", true);
    expect(removeStaleStaticCanonical(doc, "/physics/gas-laws")).toBe(0);
    route.content = "route-specific";
    expect(removeStaleStaticCanonical(doc, "/physics/gas-laws")).toBe(1);
    expect(fallback.isConnected).toBe(false);
    expect(doc.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(route.content).toBe("route-specific");
    expect(removeStaleStaticCanonical(doc, "/physics/gas-laws")).toBe(0);
  });
  it("keeps all five exact redirect routes out of the submitted ICU sitemap", () => {
    const xml=readFileSync("public/sitemaps/intensive-care.xml","utf8");
    for(const alias of topicRedirects){
      expect(xml).not.toContain("<loc>https://anaesthesiacore.app"+alias.path+"</loc>");
      expect(xml).toContain("<loc>https://anaesthesiacore.app"+alias.target+"</loc>");
    }
  });
});
