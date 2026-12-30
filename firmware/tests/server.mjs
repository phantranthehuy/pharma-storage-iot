import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const admin='a'.repeat(32),device='b'.repeat(32)
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(tmpdir()+'/r12-')
writeFileSync(dir+'/current','2')
writeFileSync(dir+'/2.bin','test')
const child=spawn(process.execPath,['server/server.mjs'],{env:{VIEWER_KEY:"v".repeat(32),OTA_DIR:dir,ADMIN_KEY:admin,DEVICE_KEY:device,DB:':memory:',PORT:'18787'},stdio:['ignore','pipe','inherit']})
try{
await once(child.stdout,'data')
const api=(path,key,data)=>fetch('http://127.0.0.1:18787/'+path,{method:data?'POST':'GET',body:JSON.stringify(data),headers:{'X-Key':key}})
let sample={up:55,mv:[600,1800,1800,0,0],alarm:0,level:1,ma:0,duty:0,t:25,h:55,wet:[0,0,0],valid:1}
assert.equal((await api('api/state',device)).status,401)
assert.equal((await api('ingest',admin,sample)).status,401)
assert.equal((await api('api/cmd',admin,{cmd:'auto'})).status,403)
assert.equal((await api('api/cmd',admin,{cmd:'stop'})).status,200)
assert.equal((await (await api('ingest',device,sample)).json()).cmd,'stop')
assert.equal((await (await api('ingest',device,sample)).json()).cmd,null)
assert.equal((await (await api('api/state',admin)).json()).t,25)
assert.equal((await (await api('api/export',admin)).json()).at(-1)[2],55)
assert.deepEqual((await (await api('api/export',admin)).json()).at(-1).slice(7),[null,null])
Object.assign(sample,{wifi:1,rssi:-72,lte:1,csq:17,wet60:[1,.8,.2]})
assert.equal((await api('ingest',device,sample)).status,200)
for(let path of ['api/state','api/export']){
 let out=await (await api(path,admin)).json()
 assert.deepEqual((out.history||out).at(-1).slice(7),[-72,17])
}
sample.fc=Array.from({length:75},(_,i)=>i);sample.forecastAge=4
assert.equal((await api('ingest',device,sample)).status,200)
for(let path of ['api/state','api/export']){
 let out=await (await api(path,admin)).json(),row=(out.history||out).at(-1)
 assert.deepEqual(row[9],sample.fc);assert.equal(row[10],4)
}
assert.equal((await api('ota/2.bin',admin)).status,401)
assert.equal((await api('ota/1.bin',device)).status,404)
assert.equal(await (await api('ota/2.bin',device)).text(),'test')
for(const [fw,duty,netCheck,otaStatus,want] of [[1,0,1,0,2],[2,0,1,0],[1,50,1,0],[1,0,0,0],[1,0,1,1],[1,0,1,-1]]){
 const out=await (await api('ingest',device,{...sample,fw,duty,netCheck,otaStatus})).json()
 assert.equal(out.ota,want)
}
assert.equal((await (await api('api/state','v'.repeat(32))).json()).readOnly,true)
assert.equal((await api('api/cmd','v'.repeat(32),{cmd:'stop'})).status,401)
const v5={...sample,boot:12,seq:1,fw:5,field:1,otaStatus:0,arm:0,permit:0,level:1,duty:0,auto:0,lock:0,runSec:60,limit:60}
const ingest5=async()=>await (await api('ingest',device,{...v5,seq:v5.seq++})).json()
const issue=async data=>await api('api/cmd',admin,data)
await ingest5()
const manual={cmd:'manual',pwm:70,seconds:5}
assert.equal((await issue(manual)).status,403)
v5.permit=1;await ingest5()
for(const bad of [{pwm:101},{seconds:0},{seconds:31},{pwm:50.1}])assert.equal((await issue({...manual,...bad})).status,403)
let q=await (await issue(manual)).json()
assert.ok(q.id)
assert.equal((await (await issue({cmd:'mute'})).json()).ok,false)
let resp=await ingest5()
assert.equal(resp.id,q.id);assert.equal(resp.seconds,5);assert.equal(resp.pwm,70)
v5.receipt=q.id;await ingest5()
assert.equal((await (await api('api/operations',admin)).json())[0].result,1)
assert.equal((await api('api/operations',device)).status,401)
await issue(manual);v5.boot++;assert.equal((await ingest5()).cmd,null)
await issue(manual);await issue({cmd:'stop'});assert.equal((await ingest5()).cmd,'stop')
v5.level=0;await ingest5();assert.equal((await issue(manual)).status,403)
await issue({cmd:'sound',on:0});assert.equal((await ingest5()).on,0)
const dual=JSON.stringify({...v5,seq:999,ph:79.956}).replace('"ph":79.956','"ph":100,"ph":79.956')
await fetch('http://127.0.0.1:18787/ingest',{method:'POST',headers:{'X-Key':device},body:dual})
const check=await (await api('api/state',admin)).json()
assert.equal(check.pHigh,100);assert.equal(check.ph,79.956)
sample.fc=[1];assert.equal((await api('ingest',device,sample)).status,400)
console.log('server OK')
}finally{child.kill();rmSync(dir,{recursive:true})}
