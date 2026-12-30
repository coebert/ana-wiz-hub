import {describe,it,expect,vi} from 'vitest';
import {createNativeAccount} from '@/lib/native-account';
const user={id:'base44-user',email:'user@example.invalid',is_verified:true};
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status});
const card={id:'c',question:'Question?',answer:'Exact paragraph.\n\nAnother paragraph.',sourceFile:'x',tupleIndex:1,contentHash:'a'.repeat(64)};
const next={...card,id:'d'};
const deck={schema:1 as const,topicId:'t',path:'/topic',title:'Topic',exams:['final' as const],revision:'b'.repeat(64),cards:[card,next],references:[]};
describe('native Base44 account',()=>{
 it('validates a login token against canonical HTTPS User/me and never gives it to UI',async()=>{
  const transport=vi.fn().mockResolvedValueOnce(json({access_token:'test-token'})).mockResolvedValueOnce(json(user));
  const session=createNativeAccount(transport);await session.login(user.email,'test-password');
  expect(session.getSnapshot()).toEqual({id:user.id,email:user.email});
  expect(transport.mock.calls[0][0]).toMatch(/^https:\/\/migrated-from-lovable-72befee2\.base44\.app\/api\/apps\/6aac4e437f1bfbc772befee2\/auth\/login$/);
  expect(transport.mock.calls[0][1]).toMatchObject({credentials:'omit',redirect:'error',headers:{'X-App-Id':'6aac4e437f1bfbc772befee2'}});
  expect(transport.mock.calls[1][1].headers.Authorization).toBe('Bearer test-token');
  session.signOut();expect(session.getSnapshot()).toBeNull();
 });
 it('requires platform-verified email',async()=>{
  const transport=vi.fn().mockResolvedValueOnce(json({access_token:'test-token'})).mockResolvedValueOnce(json({...user,is_verified:false}));
  const session=createNativeAccount(transport);await expect(session.login(user.email,'password')).rejects.toMatchObject({status:403});expect(session.getSnapshot()).toBeNull();
 });
 it('supports signup, resend, reset, and verification without legacy identity',async()=>{
  const transport=vi.fn().mockResolvedValueOnce(json({})).mockResolvedValueOnce(json({})).mockResolvedValueOnce(json({})).mockResolvedValueOnce(json({access_token:'test-token'})).mockResolvedValueOnce(json(user));
  const session=createNativeAccount(transport);await session.register(user.email,'password');await session.resend(user.email);await session.reset(user.email);await session.verify(user.email,'123456');
  expect(transport.mock.calls.map(c=>c[0].split('/').pop())).toEqual(['register','resend-otp','reset-password-request','verify-otp','me']);
  expect(JSON.parse(transport.mock.calls[3][1].body)).toEqual({email:user.email,otp_code:'123456'});
 });
 it('only returns exact source feedback and canonical next card, requires a session',async()=>{
  const transport=vi.fn().mockResolvedValueOnce(json({access_token:'test-token'})).mockResolvedValueOnce(json(user)).mockResolvedValueOnce(json({excerpts:['Exact paragraph.'],nextCardId:'d'})).mockResolvedValueOnce(json({excerpts:['invented clinical fact'],nextCardId:'d'})).mockResolvedValueOnce(json({error:'expired'},401));
  const session=createNativeAccount(transport);
  await expect(session.coach(deck,card,'This is an answer.')).rejects.toMatchObject({status:401});expect(transport).not.toHaveBeenCalled();
  await session.login(user.email,'password');expect(await session.coach(deck,card,'This is an answer.')).toEqual({excerpts:['Exact paragraph.'],nextCardId:'d'});
  await expect(session.coach(deck,card,'This is an answer.')).rejects.toThrow('did not match');
  await expect(session.coach(deck,card,'This is an answer.')).rejects.toMatchObject({status:401});expect(session.getSnapshot()).toBeNull();
 });
 it('does not accept late login or feedback after logout',async()=>{
  let resolve!: (r:Response)=>void;
  const transport=vi.fn().mockImplementationOnce(()=>new Promise<Response>(r=>{resolve=r;}));
  const session=createNativeAccount(transport);const pending=session.login(user.email,'password');session.signOut();resolve(json({access_token:'stale'}));await expect(pending).rejects.toThrow('cancelled');expect(session.getSnapshot()).toBeNull();
 });
 it('rejects history attributed to another Base44 user',async()=>{
  const transport=vi.fn().mockResolvedValueOnce(json({access_token:'test-token'})).mockResolvedValueOnce(json(user)).mockResolvedValueOnce(json({target_user_id:'different',tables:{user_topic_progress:[{}]}}));
  const session=createNativeAccount(transport);await session.login(user.email,'password');await expect(session.historicalSummary()).rejects.toThrow('could not be verified');
 });
 it('refuses incomplete sign-in responses without publishing a session',async()=>{
  for(const result of [{},{access_token:'   '},{mfa_required:true}]){
   const transport=vi.fn().mockResolvedValueOnce(json(result));
   const session=createNativeAccount(transport);
   await expect(session.login(user.email,'password')).rejects.toThrow('Sign-in is not complete');
   expect(session.getSnapshot()).toBeNull();expect(transport).toHaveBeenCalledTimes(1);
  }
 });
 it('requires every archive collection, read-only flag and verified identity basis',async()=>{
  const allTables={user_topic_progress:[{}],user_subsection_progress:[],user_study_time:[],user_recent_topics:[],viva_attempts:[],srs_reviews:[]};
  const complete={target_user_id:user.id,read_only:true,identity_basis:'verified_email',tables:allTables};
  const transport=vi.fn().mockResolvedValueOnce(json({access_token:'test-token'})).mockResolvedValueOnce(json(user)).mockResolvedValueOnce(json(complete)).mockResolvedValueOnce(json({...complete,tables:{user_topic_progress:[{}]}})).mockResolvedValueOnce(json({...complete,read_only:false})).mockResolvedValueOnce(json({...complete,identity_basis:'unverified'}));
  const session=createNativeAccount(transport);await session.login(user.email,'password');
  expect(await session.historicalSummary()).toEqual({user_topic_progress:1,user_subsection_progress:0,user_study_time:0,user_recent_topics:0,viva_attempts:0,srs_reviews:0});
  for(let i=0;i<3;i++)await expect(session.historicalSummary()).rejects.toThrow('could not be verified');
 });
});
