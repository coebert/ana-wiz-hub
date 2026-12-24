// Validate the actual built monographs and established sitemap paths. No network.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {descriptionTags, metaAttribute} from './seo-description.mjs';
const SITE='https://anaesthesiacore.app';
const dist=path.resolve('dist');
const locs=xml=>Array.from(xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g),m=>m[1]);
const children=locs(fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8'));
const groups=['core','physics','physiology','pharmacology','clinical','intensive-care','perioperative','anatomy','chemistry','drugs'];
assert.deepEqual([...children].sort(),groups.map(g=>SITE+'/sitemaps/'+g+'.xml').sort(),'Ten established child sitemap URLs');
const membership=children.flatMap(u=>locs(fs.readFileSync(path.join(dist,new URL(u).pathname.slice(1)),'utf8')));
assert.equal(new Set(membership).size,membership.length,'duplicate sitemap URL');
const drugs=membership.map(u=>new URL(u)).filter(u=>/^\/drugs\/[^/]+$/.test(u.pathname));
assert.ok(drugs.length>=208,'Original teaching monograph inventory shrank');
const reported=['prochlorperazine','omeprazole','gabapentin','insulin-actrapid','metoclopramide','apixaban'];
for(const slug of reported)assert.ok(drugs.some(u=>u.pathname==='/drugs/'+slug),'Reported monograph missing: '+slug);
const routes=[...membership.map(u=>{const url=new URL(u);assert.equal(url.origin,SITE);assert.equal(url.search+url.hash,'');return url.pathname;}),...drugs.map(u=>'/reference'+u.pathname)];
for(const route of routes){
  const html=fs.readFileSync(path.join(dist,route.slice(1),'index.html'),'utf8');
  const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
  assert.ok(head,'missing head: '+route);
  const canonical=Array.from(head.matchAll(/<link\b[^>]*\brel\s*=\s*"canonical"[^>]*>/gi),m=>m[0].match(/\bhref\s*=\s*"([^"]*)"/i)?.[1]);
  assert.deepEqual(canonical,[SITE+route],'wrong/duplicate canonical: '+route);
  const desc=descriptionTags(head);
  assert.equal(desc.length,1,'description count: '+route);
  assert.ok(metaAttribute(desc[0],'content')?.trim(),'empty description: '+route);
}
console.log(JSON.stringify({sitemapPages:membership.length,referenceDrugRoutes:drugs.length,reportedReferences:reported.length,canonicalAndDescriptionChecks:routes.length}));
