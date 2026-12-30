import { cloneElement, isValidElement, Children, type ReactNode, type ReactElement, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useExamFilter } from "@/contexts/ExamFilterContext";
import concepts from "@/data/nativeCoreConcepts.json";
const map=new Map(concepts.flatMap(c=>c.aliases.map(a=>[a.toLowerCase(),c] as const)));
const escaped=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const pattern=new RegExp('(?<![\\p{L}\\p{N}_])('+[...map.keys()].sort((a,b)=>b.length-a.length).map(escaped).join('|')+')(?![\\p{L}\\p{N}_])','giu');
const excluded=new Set(['a','button','input','textarea','select','option','svg','path','code','pre','h1','h2','h3','h4','h5','h6']);
export function matches(text:string,topicId?:string){
 const seen=new Set<string>();
 return [...text.matchAll(pattern)].flatMap(m=>{
  const c=map.get(m[0].toLowerCase());const index=m.index??0;
  if(!c||c.topicId===topicId||seen.has(c.id))return [];
  const before=text.slice(Math.max(0,index-85),index),after=text.slice(index+m[0].length,index+m[0].length+100);
  if (c.id==='shunt'&&/^shunt(?:ing)?$/i.test(m[0])&&(/\b(?:portosystemic|AV|arteriovenous|carotid|VP|CSF|surgical|fetal|foetal)\s+$/i.test(before)||!/(?:ventilat|perfus|pulmonary|alveol|hypox|oxygen|atelect|ARDS|V\/Q|OLV|one.lung)/i.test(before+after)))return [];
  if(/(?:https?:\/\/|www\.)[^\s]*$/i.test(text.slice(0,index)))return [];
  seen.add(c.id);return [{index,end:index+m[0].length,concept:c}];
 });
}
function LinkedText({text,topicId}:{text:string;topicId?:string}){
 const {setActiveExam}=useExamFilter();const found=matches(text,topicId);
 let position=0;const nodes:ReactNode[]=[];
 for(const m of found){nodes.push(text.slice(position,m.index));nodes.push(<Link key={m.index} to={m.concept.path} state={{coreConcept:true}} onClick={()=>setActiveExam(null)} className="text-primary underline underline-offset-2 decoration-primary/70 font-medium" title={'Core concept: '+m.concept.aliases[0]}>{text.slice(m.index,m.end)}</Link>);position=m.end;}
 nodes.push(text.slice(position));return <>{nodes}</>;
}
export function linkConceptNodes(node:ReactNode,topicId?:string):ReactNode{
 if(typeof node==='string')return matches(node,topicId).length?<LinkedText text={node} topicId={topicId}/>:node;
 if(Array.isArray(node))return Children.map(node,n=>linkConceptNodes(n,topicId));
 if(!isValidElement(node))return node;
 const e=node as ReactElement<{children?:ReactNode}>;
 if(typeof e.type==='string'&&excluded.has(e.type)||e.type===Link||e.props.children==null)return node;
 return cloneElement(e,undefined,linkConceptNodes(e.props.children,topicId));
}
export function CoreConceptScroll(){
 const location=useLocation();
 useEffect(()=>{
  if(!location.state?.coreConcept||!location.hash)return;
  const id=location.hash.slice(1);let stopped=false;
  const jump=()=>{const target=document.getElementById(id);if(!target||stopped)return false;target.scrollIntoView({block:'start'});target.style.scrollMarginTop='6rem';target.scrollIntoView({block:'start'});return true;};
  if(jump())return;
  const observer=new MutationObserver(()=>{if(jump())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});
  const timer=window.setTimeout(()=>observer.disconnect(),3000);
  return()=>{stopped=true;observer.disconnect();window.clearTimeout(timer);};
 },[location.key,location.hash,location.state]);
 return null;
}
