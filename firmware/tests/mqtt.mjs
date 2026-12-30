import {createRequire} from 'node:module'
import net from 'node:net'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const req=createRequire(new URL('../.private/protocol/package.json',import.meta.url))
const {Aedes}=await import(req.resolve('aedes'))
const mqtt=req('mqtt')
const broker=new Aedes()
await broker.listen()
const srv=net.createServer(broker.handle)
srv.listen(0,'127.0.0.1')
await once(srv,'listening')
const rows=readFileSync('evidence/web.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>r.seq>=120).slice(0,6)
const client=mqtt.connect('mqtt://127.0.0.1:'+srv.address().port,{protocolVersion:4,reconnectPeriod:0,keepalive:0})
await once(client,'connect')
let got=0
broker.on('publish',(pkt,c)=>{if(c&&pkt.topic==='r12/telemetry')got++})
const s=client.stream
let tx=s.bytesWritten,rx=s.bytesRead,total=0
console.log('CONNECT/CONNACK excluded',tx,rx)
try{
 for(const r of rows){
  let data=JSON.stringify(r,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)
  const packet=once(client,'packetreceive');await client.publishAsync('r12/telemetry',data,{qos:1})
  assert.equal((await packet)[0].cmd,'puback')
  console.log(r.seq,data.length,s.bytesWritten-tx,s.bytesRead-rx)
  total+=s.bytesWritten-tx+s.bytesRead-rx;tx=s.bytesWritten;rx=s.bytesRead
 }
 assert.equal(got,6);console.log('QoS1 total',total,'broker received',got)
}finally{await client.endAsync();srv.close();await broker.close()}
