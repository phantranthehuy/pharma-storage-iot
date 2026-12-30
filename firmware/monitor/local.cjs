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
 p.on('pageerror',e=>console.log('error',e.message))
 await p.route('**/*',async r=>{
 const req=r.request(),u=new URL(req.url())
 if(u.origin!==base||req.method()!=='GET')return r.abort()
 try{let res=await fetch(req.url(),{headers:{'X-Key':req.headers()['x-key']||''}});await r.fulfill({status:res.status,contentType:res.headers.get('content-type'),body:Buffer.from(await res.arrayBuffer())})}catch(e){await r.abort()}
 })
 await p.goto(base,{waitUntil:'domcontentloaded'});await p.fill('#key',key);await p.click('#login button');await p.waitForSelector('#login',{state:'hidden'})
 let prev=-1
 for(let i=0;i<6;i++){
 let r=await get(key).catch(()=>get(key));assert.equal(r.status,200);let a=await r.json()
 console.log('HTTP',r.status,a.up,a.t,a.h,a.rssi);assert(a.monitor&&a.valid&&a.up>prev&&a.fc.length===75);prev=a.up
 fs.appendFileSync('evidence/web.jsonl',JSON.stringify(a)+'\n');await p.waitForTimeout(2600)
 }
 console.log('UI uptime',await p.evaluate(()=>S.up));await p.screenshot({path:'evidence/dashboard.png'})
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(1200);console.log('mobile width',await p.evaluate(()=>document.documentElement.scrollWidth));await p.screenshot({path:'evidence/mobile.png'})
 }finally{await b.close()}
})()
