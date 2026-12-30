import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link,useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageSection } from '@/components/layout/PageSection';
import { nativeAccount,useNativeAccount,NativeAccountError } from '@/lib/native-account';
type Mode='login'|'signup'|'verify'|'reset';
export default function NativeOnlineAccount(){
 const account=useNativeAccount();const [params]=useSearchParams();
 const [mode,setMode]=useState<Mode>(params.get('mode')==='signup'?'signup':'login');
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[code,setCode]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState('');
 const [history,setHistory]=useState<Record<string,number>|null>(null),[historyStatus,setHistoryStatus]=useState('');
 const action=useRef(0);
 useEffect(()=>{setHistory(null);setHistoryStatus('');return ()=>{action.current++;};},[account?.id]);
 const change=(next:Mode)=>{setMode(next);setPassword('');setConfirm('');setCode('');setError('');setStatus('');};
 const target=params.get('returnTo'); const returnTo=target&&/^\/viva(?:[/?]|$)/.test(target)&&!target.includes('\\')?target:'/viva';
 async function submit(e:FormEvent){
  e.preventDefault();if(busy)return;
  if(mode==='signup'&&password!==confirm){setError('The passwords do not match.');return;}
  setBusy(true);setError('');setStatus('');
  try{
   if(mode==='login'){await nativeAccount.login(email,password);setPassword('');}
   else if(mode==='signup'){await nativeAccount.register(email,password);change('verify');setStatus('Check your email for the verification code.');}
   else if(mode==='verify'){await nativeAccount.verify(email,code);setCode('');}
   else {await nativeAccount.reset(email);setStatus('If the address has an account, check your email to finish resetting your password.');}
  }catch(e){setError(e instanceof NativeAccountError?e.message:'Something went wrong. Please retry.');}
  finally{setBusy(false);}
 }
 async function historical(){
  const run=++action.current;setHistory(null);setHistoryStatus('Checking your verified account…');
  try{const result=await nativeAccount.historicalSummary();if(run===action.current){setHistory(result);setHistoryStatus('');}}
  catch(e){if(run===action.current)setHistoryStatus(e instanceof NativeAccountError&&e.status===409?'No confirmed historical record was linked, or the link needs review. Existing data has not been changed.':'Historical learning could not be loaded. Try again.');}
 }
 return <PageSection width="wide" spacing="loose" innerClassName="max-w-lg mx-auto">
 <h1 className="h1">{account?'Your AnaesthesiaCore account': mode==='signup'?'Create an account':mode==='verify'?'Verify your email':mode==='reset'?'Reset your password':'Log in to AnaesthesiaCore'}</h1>
 {account?<div className="space-y-4 mt-5"><p>Signed in as <strong className="break-all">{account.email}</strong>.</p>
 <Button asChild size="lg"><Link to={returnTo}>Start AI viva practice</Link></Button>
 <section className="border rounded-lg p-4 space-y-3"><h2 className="h3">Previous learning</h2><p className="text-sm text-muted-foreground">Check the read-only historical learning records linked to your verified email. Current device progress remains local.</p><Button variant="outline" onClick={()=>void historical()}>Check historical learning</Button>{historyStatus&&<p role="status" className="text-sm">{historyStatus}</p>}{history&&<ul className="text-sm space-y-1"><li>Topic progress records: {history.user_topic_progress}</li><li>Subsection progress records: {history.user_subsection_progress}</li><li>Study-time records: {history.user_study_time}</li><li>Previous viva attempts: {history.viva_attempts}</li><li>Recent-topic records: {history.user_recent_topics}</li><li>Spaced-repetition reviews: {history.srs_reviews}</li></ul>}</section>
 <Button variant="outline" onClick={()=>{nativeAccount.signOut();change('login');setEmail('');}}>Log out</Button></div>:
 <><p className="mt-3 text-muted-foreground">Use the same account as the website for AI viva coaching. If you used the old app, register with your original verified email; passwords were not transferred.</p>
 <form onSubmit={submit} className="mt-6 space-y-4">
 <div><label htmlFor="native-email">Email address</label><Input id="native-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} disabled={busy||mode==='verify'}/></div>
 {(mode==='login'||mode==='signup')&&<div><label htmlFor="native-password">Password</label><Input id="native-password" required minLength={mode==='signup'?8:1} type="password" autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/></div>}
 {mode==='signup'&&<div><label htmlFor="native-confirm">Confirm password</label><Input id="native-confirm" required type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} disabled={busy}/></div>}
 {mode==='verify'&&<div><label htmlFor="native-code">Email verification code</label><Input id="native-code" autoComplete="one-time-code" inputMode="numeric" required value={code} onChange={e=>setCode(e.target.value)} disabled={busy}/></div>}
 {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{status&&<p role="status" className="text-sm">{status}</p>}
 <Button className="w-full min-h-11" type="submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':mode==='verify'?'Verify and log in':mode==='reset'?'Send password reset email':'Log in'}</Button>
 </form>
 <div className="mt-4 flex flex-wrap gap-2">
 {mode!=='signup'&&<Button variant="outline" disabled={busy} onClick={()=>change('signup')}>Create account</Button>}
 {mode!=='login'&&<Button variant="outline" disabled={busy} onClick={()=>change('login')}>Back to log in</Button>}
 {mode==='login'&&<><Button variant="ghost" disabled={busy} onClick={()=>change('reset')}>Forgot password?</Button><Button variant="ghost" disabled={busy||!email} onClick={()=>change('verify')}>Verify email</Button></>}
 {mode==='verify'&&<Button variant="ghost" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await nativeAccount.resend(email);setStatus('Check your email for a new code.');}catch{setError('Could not resend the code. Try again.');}finally{setBusy(false);}}}>Resend code</Button>}
 </div><p className="mt-4 text-sm"><a className="text-primary underline" href="https://migrated-from-lovable-72befee2.base44.app/login" target="_blank" rel="noopener noreferrer">Open website sign-in</a> for Google sign-in or additional verification. Website sign-in is separate from this native app session.</p></>}
 <p className="mt-5 text-xs text-muted-foreground">Online sign-in lasts for this app session. The teaching library and local rehearsal are available offline. Personal learning on this device is not automatically synced to your online account.</p>
 <Button asChild variant="ghost" className="mt-4"><Link to="/revise">Continue to revision</Link></Button>
 </PageSection>;
}
