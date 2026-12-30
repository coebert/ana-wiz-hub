import {describe,it,expect} from 'vitest';
import {matches,linkConceptNodes} from '@/components/topic/CoreConceptLinks';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import concepts from '@/data/nativeCoreConcepts.json';
import {readFileSync} from 'node:fs';
describe('concept links',()=>{
 it('uses the exact shunt anchor and ignores surgical or portal shunts',()=>{
  const match=matches('Pulmonary shunt causes hypoxaemia','thoracic-anaesthesia');
  expect(match[0].concept.path).toBe('/physiology/ventilation-perfusion#shunt');
  expect(matches('Portosystemic shunt affects oxygenation','clinical').some(x=>x.concept.id==='shunt')).toBe(false);
  expect(matches('Pulmonary shunt','ventilation-perfusion')).toEqual([]);
 });
 it('links native paragraph text without changing or nesting links',()=>{
  const html=renderToStaticMarkup(<MemoryRouter><div>{linkConceptNodes(<p>Pulmonary shunt. <a href="/example">Pulmonary shunt</a></p>,'thoracic-anaesthesia')}</div></MemoryRouter>);
  expect(html).toContain('href="/physiology/ventilation-perfusion#shunt"');
  expect(html).toContain('<a href="/example">Pulmonary shunt</a>');
 });
 it('all mapped anchors exist in the exact destination source',()=>{
  const routes=readFileSync('src/routes/topicRoutes.ts','utf8');
  const entries=new Map([...routes.matchAll(/\["([^"]+)",\s*"([^"]+)"\]/g)].map(m=>[m[1],m[2]]));
  for(const c of concepts){const [path,id]=c.path.split('#');const name=entries.get(path);expect(name,c.path).toBeTruthy();expect(readFileSync('src/pages/topics/'+name+'.tsx','utf8')).toContain('id="'+id+'"');}
  expect(concepts).toHaveLength(34);
 });
});
