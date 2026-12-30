const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const key=fs.readFileSync('monitor/main/private.hpp','utf8').match(/READKEY "([^"]+)"/)[1]
 const base='http://'+process.argv[2],url=base+'/api/state'
 const get=token=>fetch(url,{headers:{'X-Key':token},signal:AbortSignal.timeout(20000)})
 for(const k of ['','wrong']){const r=await get(k);console.log('Unauthorized',r.status);assert.equal(r.status,401);await r.text()}
 const b=await chromium.launch({channel:'msedge'})
 try{
 let p=await b.newPage({viewport:{width:1440,height:1000}});p.setDefaultTimeout(35000)
 let errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',async r=>{
 const req=r.request(),u=new URL(req.url())
 if(u.origin!==base||req.method()!=='GET')return r.abort()
 try{let res=await fetch(req.url(),{headers:{'X-Key':req.headers()['x-key']||''}});await r.fulfill({status:res.status,contentType:res.headers.get('content-type'),body:Buffer.from(await res.arrayBuffer())})}catch(e){await r.abort()}
 })
 await p.goto(base,{waitUntil:'domcontentloaded'});await p.fill('#key',key);await p.click('#login button');await p.waitForSelector('#login',{state:'hidden'})


 await p.click('nav button:nth-child(1)')
 await p.waitForFunction(()=>S?.bench===1&&S?.harness===1&&S.seq>0)
 await p.locator('#floats').waitFor({state:'visible'});const snap=await p.evaluate(()=>({seq:S.seq,level:S.level,values:S.mv,channels:document.querySelector('#floats').innerText,duty:S.duty}))
 console.log(snap)
 assert.equal(snap.duty,0)
 for(const label of ['LOW · J504','MID · J503','HIGH · J502'])assert(snap.channels.includes(label))
 assert.equal((snap.channels.match(/Ướt/g)||[]).length,snap.level)
 assert.equal(await p.locator('[data-c]:visible').count(),0)
 await p.waitForFunction(last=>S.seq>last,snap.seq)
 console.log('Samples advancing',await p.evaluate(()=>S.seq))
 assert.deepEqual(errors,[])
 await p.locator('#floats').locator('..').screenshot({path:'evidence/float_web.png'})
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
