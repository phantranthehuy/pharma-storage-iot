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

 await p.waitForTimeout(12000)
 for(let i=1;i<=5;i++){
  await p.click('#horizons button:nth-child('+i+')')
  assert.equal(await p.locator('#horizons .sel').count(),1)
  console.log('Forecast',await p.locator('#horizons .sel').innerText(),await p.evaluate(()=>S.fc[(horizons.indexOf(horizon))*15+1]))
 }
 await p.click('#latest');await p.click('#average')
 for(let i=1;i<=7;i++){
  await p.click('nav button:nth-child('+i+')');console.log('page',await p.innerText('#heading'))
  assert.equal(await p.locator('[data-c]:visible').count(),0)
  if(i===4)assert((await p.innerText('#table')).length>20)
  if(i===5){
   await p.click('#report .primary');await p.waitForSelector('#reportActions',{state:'visible'})
   const dl=p.waitForEvent('download');await p.click('#reportActions button:nth-child(2)')
   await (await dl).saveAs('evidence/monitor.csv');console.log('exported CSV')
  }
  if(i===6)assert(await p.locator('#low').isDisabled())
 }
 assert.deepEqual(errors,[]);console.log('tabs OK')
 }finally{await b.close()}
})()
