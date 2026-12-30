// A dedicated native client for the canonical Base44 app. Never reuse the
// legacy Supabase token or send credentials to a configurable URL.
import { useSyncExternalStore } from 'react';
import type { TopicDeck, VivaCard } from './viva-deck';
const APP_ID = '6aac4e437f1bfbc772befee2';
const API = 'https://migrated-from-lovable-72befee2.base44.app/api/apps/' + APP_ID;
type Account = {id:string;email:string};
type Fetcher = typeof fetch;
export class NativeAccountError extends Error {
 constructor(message:string, public status=0) { super(message); }
}
const messages:Record<number,string> = {
 400:'Check the details you entered and try again.',401:'Sign in with your verified account and try again.',
 403:'Please verify your email or check your account access.',409:'The request could not be completed. Check your account or refresh the app.',
 429:'Please wait a moment before trying again.',
};
export function createNativeAccount(fetcher:Fetcher = (input,init)=>fetch(input,init)){
 let account:Account|null=null, token:string|null=null, generation=0;
 const listeners=new Set<()=>void>();
 const notify=()=>listeners.forEach(fn=>fn());
 const signOut=()=>{generation++;token=null;account=null;notify();};
 async function request(path:string,body?:unknown,bearer?:string|null){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),30000);
  try{
   const headers:Record<string,string>={'X-App-Id':APP_ID,'Accept':'application/json'};
   if(body!==undefined)headers['Content-Type']='application/json';
   if(bearer)headers.Authorization='Bearer '+bearer;
   const response=await fetcher(API+path,{method:body===undefined?'GET':'POST',headers,
     body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',redirect:'error',
     cache:'no-store',signal:controller.signal});
   if(!response.ok)throw new NativeAccountError(messages[response.status]||'The online service is temporarily unavailable. Try again.',response.status);
   // Do not surface service response bodies, which can contain credentials.
   return await response.json();
  }catch(e){if(e instanceof NativeAccountError)throw e;throw new NativeAccountError('Could not reach AnaesthesiaCore online. Check your connection and retry.');}
  finally{clearTimeout(timeout);}
 }
 async function establish(path:string,body:unknown){
  signOut();const run=generation;
  const data=await request(path,body);
  if(run!==generation)throw new NativeAccountError('The sign-in was cancelled.');
  if(typeof data?.access_token!=='string'||!data.access_token.trim())throw new NativeAccountError('Sign-in is not complete. Verify your email, or use the website for additional sign-in steps.');
  const me=await request('/entities/User/me',undefined,data.access_token);
  if(run!==generation)throw new NativeAccountError('The sign-in was cancelled.');
  if(typeof me?.id!=='string'||!me.id.trim()||typeof me?.email!=='string'||!me.email.trim()||me.is_verified!==true)throw new NativeAccountError('Please verify your email before signing in.',403);
  token=data.access_token;account={id:me.id,email:me.email};notify();
  return account;
 }
 async function authenticated(path:string,body:unknown){
  if(!account||!token)throw new NativeAccountError(messages[401],401);
  const run=generation;
  try{
   const response=await request(path,body,token);
   if(run!==generation)throw new NativeAccountError('Your account session changed. Try again.');
   return response;
  }catch(error){
   if(run===generation && error instanceof NativeAccountError && error.status===401)signOut();
   throw error;
  }
 }
 return {
  subscribe:(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener);};},
  getSnapshot:()=>account, signOut,
  login:(email:string,password:string)=>establish('/auth/login',{email:email.trim(),password}),
  async register(email:string,password:string){signOut(); await request('/auth/register',{email:email.trim(),password});},
  verify:(email:string,code:string)=>establish('/auth/verify-otp',{email:email.trim(),otp_code:code.trim()}),
  async resend(email:string){await request('/auth/resend-otp',{email:email.trim()});},
  async reset(email:string){await request('/auth/reset-password-request',{email:email.trim()});},
  async historicalSummary(){
   const user=account; const data=await authenticated('/functions/migrationLearning',{action:'mine'});
   const names=['user_topic_progress','user_subsection_progress','user_study_time','user_recent_topics','viva_attempts','srs_reviews'];
   // An incomplete or misattributed archive is not evidence of zero activity.
   if(!user||data?.target_user_id!==user.id||data.read_only!==true||!['verified_binding','verified_email'].includes(data.identity_basis)||!data.tables||typeof data.tables!=='object'||Array.isArray(data.tables)||!names.every(name=>Array.isArray(data.tables[name])))throw new NativeAccountError('Historical learning records could not be verified.');
   return Object.fromEntries(names.map(name=>[name,data.tables[name].length])) as Record<string,number>;
  },
  async coach(deck:TopicDeck,card:VivaCard,answer:string){
   if(answer.trim().length<10||answer.length>5000)throw new NativeAccountError('Enter an answer of 10–5,000 characters.',400);
   if(!deck.cards.some(c=>c.id===card.id&&c.answer===card.answer))throw new NativeAccountError('Practice source does not match.',409);
   const data=await authenticated('/functions/vivaCoach',{topicId:deck.topicId,revision:deck.revision,cardId:card.id,answer});
   if(!Array.isArray(data?.excerpts)||data.excerpts.length>3||!data.excerpts.every((p:unknown)=>typeof p==='string'&&card.answer.split(/\n\s*\n/).filter(x=>x.trim()).includes(p))||
     !(data.nextCardId===null||deck.cards.some(c=>c.id!==card.id&&c.id===data.nextCardId)))throw new NativeAccountError('Coach response did not match the current sources. Compare your answer manually.');
   return {excerpts:data.excerpts as string[],nextCardId:data.nextCardId as string|null};
  }
 };
}
export const nativeAccount=createNativeAccount();
export function useNativeAccount(){return useSyncExternalStore(nativeAccount.subscribe,nativeAccount.getSnapshot,nativeAccount.getSnapshot);}
