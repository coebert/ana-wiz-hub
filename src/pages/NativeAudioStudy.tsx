import { useState,useEffect,useRef } from "react";
import { PageSection } from "@/components/layout/PageSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { vivaManifest,useVivaDeck } from "@/hooks/useVivaDeck";
import { onlineStudy } from "@/lib/online-study";
export default function NativeAudioStudy(){
 const [query,setQuery]=useState(''),[topicId,setTopicId]=useState(''),[active,setActive]=useState<number|null>(null),[error,setError]=useState('');
 const {deck,loading,error:deckError}=useVivaDeck(topicId);
 const run=useRef(0);
 const stop=()=>{run.current++;window.speechSynthesis?.cancel();setActive(null);};
 useEffect(()=>{stop();return()=>{run.current++;window.speechSynthesis?.cancel();};},[topicId]);
 function read(index:number){
  stop();setError('');
  if(!window.speechSynthesis||!deck?.cards[index]){setError('Read-aloud is unavailable on this device. The source text remains below.');return;}
  const card=deck.cards[index],id=++run.current; const utterance=new SpeechSynthesisUtterance(card.question+'. '+card.answer);utterance.lang='en-GB';utterance.rate=.9;
  utterance.onend=()=>{if(id===run.current)setActive(null);};
  utterance.onerror=()=>{if(id===run.current){setActive(null);setError('Audio could not play. Try again or read the source answer.');}};
  setActive(index);window.speechSynthesis.speak(utterance);
 }
 return <PageSection width="wide" spacing="loose">
  <h1 className="h1">Podcasts and audio study</h1>
  <p className="mt-3 text-muted-foreground">Browse the online library for reviewed podcast recordings. Listen to the bundled, source-linked viva questions and answers below using your device's voice; these are read-aloud teaching, not recorded podcasts.</p>
  <Button asChild className="mt-4"><a href={onlineStudy.podcasts} target="_blank" rel="noopener noreferrer">Open online podcast library</a></Button>
  <h2 className="h2 mt-8 mb-3">Read-aloud study</h2>
  <label htmlFor="native-audio-search" className="font-medium text-sm">Find a topic</label><Input id="native-audio-search" value={query} onChange={e=>setQuery(e.target.value)} className="my-3" placeholder="Search topics"/>
  <select aria-label="Audio topic" className="w-full p-3 bg-background border rounded-md" value={topicId} onChange={e=>{stop();setTopicId(e.target.value);setError('');}}><option value="">Choose a topic</option>{vivaManifest.topics.filter(t=>t.count>0&&(t.id===topicId||t.title.toLowerCase().includes(query.toLowerCase()))).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select>
  {topicId&&loading&&<p role="status" className="mt-4">Loading teaching…</p>}{(error||deckError)&&<p role="alert" className="mt-4 text-destructive">{error||deckError}</p>}
  {deck?.cards.map((card,i)=><div key={card.id} className="rounded-lg border p-4 mt-4 space-y-3"><h3 className="font-semibold">{card.question}</h3><Button onClick={()=>active===i?stop():read(i)} variant="outline">{active===i?'Stop reading':'Listen to teaching'}</Button><details><summary>Read source answer</summary><p className="whitespace-pre-wrap mt-2">{card.answer}</p></details></div>)}
 </PageSection>
}
