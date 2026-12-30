import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
const dir=mkdtempSync(join(tmpdir(),'r12-dedup-'))
const env={ADMIN_KEY:randomBytes(16).toString('hex'),DEVICE_KEY:randomBytes(16).toString('hex'),DB:join(dir,'data.sqlite'),PORT:'18796'}
let child
async function start(){
 child=spawn(process.execPath,['server/server.mjs'],{env,stdio:['ignore','pipe','inherit']})
 await once(child.stdout,'data')
}
async function stop(){if(child&&child.exitCode===null){child.kill();await once(child,'exit')}}
async function api(body,code=200){
 const res=await fetch('http://127.0.0.1:18796/'+(body?'ingest':'api/export'),{method:body?'POST':'GET',headers:{'X-Key':body?env.DEVICE_KEY:env.ADMIN_KEY},body:body&&JSON.stringify(body)})
 assert.equal(res.status,code);return res.json()
}
try{
 const a={...JSON.parse(readFileSync('evidence/web.jsonl','utf8').split('\n')[0]),boot:45,seq:1}
 await start()
 await api({...a,seq:0},400)
 assert.deepEqual(await api(a),{cmd:null})
 assert((await api(a)).duplicate)
 assert.equal((await api()).length,1)
 await stop();await start()
 assert((await api(a)).duplicate)
 await api({...a,seq:2})
 await api({...a,boot:47})
 assert.equal((await api()).length,3)
 console.log('5 valid attempts: 3 records, 2 duplicates ignored (including after restart). Rejected seq=0.')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
