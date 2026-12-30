import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const admin=randomBytes(16).toString('hex'),device=randomBytes(16).toString('hex'),dir=mkdtempSync(join(tmpdir(),'r12-'))
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const env={ADMIN_KEY:admin,DEVICE_KEY:device,DB:join(dir,'data.sqlite'),PORT:'18795',PATH:dir,SNS_TOPIC_ARN:'stub-only'}
writeFileSync(join(dir,'aws'),'#!/bin/sh\necho "$*" >> "'+dir+'/mock.log"\n',{mode:0o700})
let child
async function start(){
 child=spawn(process.execPath,['server/server.mjs'],{env,stdio:['ignore','pipe','inherit']})
 await once(child.stdout,'data')
}
async function stop(){if(child&&child.exitCode===null){child.kill();await once(child,'exit')}}
async function api(path,body,code=200){
 const res=await fetch('http://127.0.0.1:18795/'+path,{method:body?'POST':'GET',headers:{'X-Key':path==='ingest'?device:admin},body:body&&JSON.stringify(body)})
 assert.equal(res.status,code);return res.json()
}
try{
 await start()
 const [a]=readFileSync('evidence/web.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(x=>x.seq===123)
 assert(a.alarm===16)
 assert((await api('api/state')).empty)
 await api('ingest',{...a,mv:[]},400)
 await api('ingest',{...a,fc:[...a.fc,1]},400)
 await api('ingest',{...a,up:'1'},400)
 await api('ingest',{...a,note:'x'.repeat(8500)},413)
 await api('api/export?start=30&end=2',null,400)
 await api('api/export?start=0&end=2764800000',null,400)
 await api('ingest',a);await delay(40);await api('ingest',a)
 await delay(100)
 assert.equal((await api('api/export')).length,2)
 assert.match(readFileSync(join(dir,'mock.log'),'utf8'),/Nhiet do/)
 assert.equal(readFileSync(join(dir,'mock.log'),'utf8').trim().split('\n').length,1)
 console.log('Empty + invalid 400 x5 + oversize 413 + mock SNS, 2 duplicate stored rows and 1 alert OK')
 await stop();await start()
 assert.equal((await api('api/state')).history.length,2)
 console.log('SQLite restart OK')
 await api('api/cmd',{cmd:'stop'})
 assert.equal((await api('api/cmd',{cmd:'mute'})).ok,false)
 await delay(31000)
 assert.equal((await api('ingest',{...a,alarm:0})).cmd,null)
 console.log('Pending priority, expiry at 31 s OK')
 await delay(105000)
 const out=readFileSync(join(dir,'mock.log'),'utf8')
 assert.match(out,/mat du lieu tren 90 giay/)
 assert((await api('api/state')).age>=90)
 console.log('Stale >90 s mock SNS OK (local executable only)')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
