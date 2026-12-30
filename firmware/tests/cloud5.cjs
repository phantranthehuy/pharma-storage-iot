const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
;(async()=>{
 const admin='a'.repeat(32),device='b'.repeat(32),base='http://127.0.0.1:18789'
 const child=spawn(process.execPath,['server/server.mjs'],{env:{ADMIN_KEY:admin,DEVICE_KEY:device,DB:':memory:',PORT:'18789'},stdio:['ignore','pipe','inherit']})
 let b
 try{
 await once(child.stdout,'data');b=await chromium.launch({channel:'msedge'})
 const p=await b.newPage();p.setDefaultTimeout(5000);let errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('file://'+process.cwd()+'/main/index.html')
 const sample=await p.evaluate(()=>({...S,ready:+S.ready,valid:+S.valid}))
 async function post(){return await(await fetch(base+'/ingest',{method:'POST',headers:{'X-Key':device},body:JSON.stringify(sample)})).json()}
 assert.deepEqual(await post(),{cmd:null});await p.goto(base);await p.fill('#key',admin);await p.click('#login button');await p.waitForSelector('#login',{state:'hidden'})
 Object.assign(sample,{fw:5,boot:1,seq:1,field:1,permit:1,manual:0,auto:0,level:1,ma:0,arm:0,lock:0,valid:1,otaStatus:0,runSec:60,limit:60,rest:5,pl:50,pm:50,pHigh:100,start:2,mask:63})
 await post();await p.evaluate(()=>poll());await p.click('nav button:nth-child(2)')
 await p.waitForSelector('#manual5');p.on('dialog',d=>d.accept())
 await p.click('#manual5');await p.waitForFunction(()=>waiting5?.id)
 sample.seq++;let request=await post();assert.equal(request.cmd,'manual')
 sample.seq++;sample.receipt=request.id;await post();await p.evaluate(()=>poll())
 await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('chấp nhận'))
 sample.seq++
 assert(await p.locator('#pwmBox').isHidden());await p.click('.stop');await p.waitForSelector('#toast')
 assert.equal((await post()).cmd,'stop')
 await p.click('nav button:nth-child(5)');await p.click('#report .primary');await p.waitForSelector('#reportActions',{state:'visible'})
 await p.click('nav button:nth-child(6)');assert(await p.locator('#low').isDisabled())
 assert.deepEqual(errors,[]);console.log('Cloud UI OK')
 }finally{if(b)await b.close();child.kill()}
})()
