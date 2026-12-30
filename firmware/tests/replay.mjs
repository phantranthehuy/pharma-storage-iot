import {spawn} from 'node:child_process'
import http from 'node:http'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const admin=randomBytes(16).toString('hex'),device=randomBytes(16).toString('hex'),port=18791
const child=spawn(process.execPath,['server/server.mjs'],{env:{ADMIN_KEY:admin,DEVICE_KEY:device,DB:':memory:',PORT:String(port)},stdio:['ignore','pipe','inherit']})
const agent=new http.Agent({keepAlive:true,maxSockets:1})
const rows=readFileSync('evidence/web.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>r.seq>=120).slice(0,6)
assert.equal(rows.length,6)
let written=0,read=0,conn
async function req(path,key,data,measure=false){
 const body=data?JSON.stringify(data,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v):''
 const q=http.request({host:'127.0.0.1',port,agent,path,method:body?'POST':'GET',headers:{'X-Key':key,...(body?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}:{})}})
 q.end(body)
 const [res]=await once(q,'response'),sock=q.socket
 let reply='';for await (const b of res)reply+=b
 if(measure){
  if(conn)assert.equal(sock,conn)
  conn=sock
  console.log(data.seq,JSON.stringify(data).length,body.length,sock.bytesWritten-written,sock.bytesRead-read)
  written=sock.bytesWritten;read=sock.bytesRead
 }
 return [res.statusCode,JSON.parse(reply)]
}
try{
 await once(child.stdout,'data')
 console.log('seq raw compact HTTP_tx HTTP_rx')
 for(const a of rows){assert.deepEqual(await req('/ingest',device,a,true),[200,{cmd:null}]);await new Promise(r=>setTimeout(r,Number(process.env.GAP_MS)||15))}
 let data=(await req('/api/export',admin))[1]
 assert.equal(data.length,6)
 data.forEach((r,i)=>{assert(Math.abs(r[1]-rows[i].t)<=.000501&&Math.abs(r[2]-rows[i].h)<=.000501);assert.equal(r[9].length,75)})
 assert.equal((await req('/api/state',admin))[1].seq,rows.at(-1).seq)
 assert.equal((await req('/ingest',admin,rows[0]))[0],401)
 assert.equal((await req('/ingest',device,{...rows[0],fc:[1]}))[0],400)
 console.log('6 records round trip OK. HTTP total',written+read,'one connection. Rejected 401 and 400.')
}finally{agent.destroy();child.kill()}
