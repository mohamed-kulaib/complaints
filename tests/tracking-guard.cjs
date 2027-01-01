const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const source=fs.readFileSync('.github/security/tracking-guard.gs','utf8');
function fixture(required=true){
 const cache=new Map(),used=new Set();let reads=0,locked=false,blocked=false;
 const holder={get:k=>cache.get(k),put:(k,v)=>{assert.ok(locked);cache.set(k,v)}};
 const lock={tryLock:()=>{if(blocked||locked)return false;locked=true;return true},releaseLock:()=>{assert.ok(locked);locked=false}};
 const context={PropertiesService:{getScriptProperties:()=>({getProperty:()=>required?'true':'false'})},LockService:{getScriptLock:()=>lock},CacheService:{getScriptCache:()=>holder},
  Utilities:{DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(_,s)=>Array.from(crypto.createHash('sha256').update(s).digest())},num_:s=>String(s||'').replace(/\D/g,''),day_:s=>s,
  officeChallenge_:(d,a)=>d.turnstile_token?.startsWith('valid-')&&a==='complaint_track'?d.turnstile_token:'',
  officeUseChallenge_:d=>{assert.ok(locked);if(used.has(d))return false;used.add(d);return true},
  rows_:()=>{reads++;return [{_ref:'2099-0001',reporter_phone:'01000000001',whatsapp:'',_status:'new',sector:'sample',area:'sample',_time:'2099-01-01',_updated:'',_sent:'',_due:'',_public:'public',national_id:'TEST_NOT_REAL',_private:'TEST_NOT_REAL'}]}};
 vm.createContext(context); vm.runInContext(source,context);
 return {track:d=>context.track_(d),cache,reads:()=>reads,setBlocked:()=>blocked=true};
}
const data={ref:'2099-0001',phone:'01000000001',turnstile_token:'valid-1'};
let f=fixture();assert.equal(f.track({...data,turnstile_token:''}).error,'challenge');assert.equal(f.reads(),0);
let ok=f.track(data);assert.equal(ok.ok,true);assert.equal(ok.status,'new');assert.ok(!JSON.stringify(ok).includes('TEST_NOT_REAL'));
assert.equal(f.track(data).error,'challenge');assert.equal(f.reads(),1);
assert.equal(f.track({...data,phone:'01000000002',turnstile_token:'valid-2'}).error,'notfound');
assert.equal(f.track({...data,phone:'1'}).error,'invalid');
f=fixture(false);assert.equal(f.track({ref:data.ref,phone:data.phone}).ok,true);
assert.equal(f.track({...data,turnstile_token:'invalid'}).error,'challenge');
f=fixture();for(let i=0;i<10;i++)f.track({...data,turnstile_token:'valid-'+i});assert.equal(f.track({...data,turnstile_token:'valid-11'}).error,'limit');assert.ok([...f.cache.keys()].every(k=>!k.includes(data.phone)&&!k.includes(data.ref)));
f=fixture();for(let i=0;i<20;i++)f.track({...data,ref:'2099-'+String(i+1000),turnstile_token:'valid-'+i});assert.equal(f.track({...data,ref:'2099-9999',turnstile_token:'valid-extra'}).error,'limit');
f=fixture();for(let i=0;i<120;i++)f.track({ref:'2099-'+String(i+1000),phone:String(10000000000+i),turnstile_token:'valid-'+i});assert.equal(f.track({...data,turnstile_token:'valid-extra'}).error,'limit');
f=fixture();f.setBlocked();assert.equal(f.track(data).error,'busy');assert.equal(f.reads(),0);
console.log('Tracking guard: rollout, challenge, replay, matching, response minimization, atomic limits and busy state passed; mock data only.');
