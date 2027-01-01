const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync('assets/track.js','utf8');
const html=fs.readFileSync('track/index.html','utf8');
assert.match(html,/data-action="complaint_track"/);
assert.match(html,/frame-src https:\/\/challenges\.cloudflare\.com/);
assert.doesNotMatch(source,/TURNSTILE_SECRET|siteverify/);
(async()=>{
 let token='',requests=[],reset=0,handler;const els=new Map();
 function element(id){if(!els.has(id))els.set(id,{value:'',hidden:false,textContent:'',classList:{toggle(){}},setAttribute(){},focus(){},replaceChildren(){},addEventListener(_event,fn){handler=fn}});return els.get(id);}
 const ctx={document:{getElementById:element,createElement:()=>({})},location:{hash:''},window:{turnstile:{getResponse:()=>token,reset:()=>reset++}},
 fetch:async(_url,options)=>{requests.push(JSON.parse(options.body));return {json:async()=>({ok:false,error:'notfound'})}},AbortSignal:{timeout:()=>undefined}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 element('ref').value='2099-0001';element('phone').value='01000000001';
 await handler({preventDefault(){}});assert.equal(requests.length,0);
 token='x'.repeat(2049);await handler({preventDefault(){}});assert.equal(requests.length,0);
 token='mock-test-token';await handler({preventDefault(){}});assert.equal(requests.length,1);
 assert.deepEqual(requests[0],{action:'track',ref:'2099-0001',phone:'01000000001',turnstile_token:'mock-test-token'});assert.equal(reset,1);
 assert.equal(element('result').hidden,true);assert.equal(element('submitBtn').disabled,false);
 console.log('Tracking client: missing/oversized challenge stays local, valid mock submission reset and error state passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
