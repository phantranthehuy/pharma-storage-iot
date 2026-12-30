import {alarmMessage} from './alarm.mjs'
import {createServer} from 'node:http'
import {getTide} from './tide.mjs'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {promisify} from 'node:util'
import {DatabaseSync} from 'node:sqlite'
import {timingSafeEqual} from 'node:crypto'
import {execFile} from 'node:child_process'
const {DEVICE_KEY:device,ADMIN_KEY:admin,SNS_TOPIC_ARN:topic}=process.env
if(!device||!admin||admin===device||Math.min(device.length,admin.length)<32)throw Error('Set distinct DEVICE_KEY and ADMIN_KEY (32+ characters)')
const viewer=process.env.VIEWER_KEY
if(viewer&&(viewer.length<32||viewer===admin||viewer===device))throw Error('Invalid viewer configuration')
const db=new DatabaseSync(process.env.DB||'r12.sqlite')
db.exec('PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS sample(ts INTEGER PRIMARY KEY,body TEXT NOT NULL)')
// One server database per device. Old clients without a boot identifier remain valid.
db.exec("CREATE UNIQUE INDEX IF NOT EXISTS sample_id ON sample(json_extract(body,'$.boot'),json_extract(body,'$.seq')) WHERE json_type(body,'$.boot') IS NOT NULL")
db.exec('CREATE TABLE IF NOT EXISTS operations(id INTEGER PRIMARY KEY,ts INTEGER,cmd TEXT,result INTEGER)')
db.exec('CREATE TABLE IF NOT EXISTS sound_schedule(singleton INTEGER PRIMARY KEY CHECK(singleton=1),untilMs INTEGER,restore INTEGER,request INTEGER,active INTEGER)')
const html=readFileSync(new URL('../main/index.html',import.meta.url))
const auth=(a,b)=>a&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const otaDir=process.env.OTA_DIR||'/opt/r12/ota'
function currentRelease(){
 try{
  const n=Number(readFileSync(otaDir+'/current','utf8'))
  return Number.isInteger(n)&&n>0&&n<=999999?n:0
 }catch{return 0}
}
let transferUntil=0,transferVersion=0
let hydroCache,hydroCachedAt=0
let pending,notified=0,previous=0,last=db.prepare("SELECT max(ts) AS t FROM sample").get().t||0,stale=false
db.exec("CREATE TABLE IF NOT EXISTS email_config(id INTEGER PRIMARY KEY,recipient TEXT,enabled INTEGER,status TEXT)")
const mailFile='/var/lib/r12/gmail.json'
let sender={user:process.env.GMAIL_USER||'',password:process.env.GMAIL_APP_PASSWORD||''}
try{sender=JSON.parse(readFileSync(mailFile,'utf8'))}catch{}
const mailReady=()=>!!(sender.user&&sender.password)
const emailValid=v=>typeof v==='string'&&v.length<=254&&/^[-a-zA-Z0-9._+]+@[-a-zA-Z0-9.]+[.][a-zA-Z]{2,}$/.test(v)
const runMail=promisify(execFile)
async function verifySender(user,password){
 await runMail('/usr/bin/python3',['-c',"import smtplib,ssl,os\nwith smtplib.SMTP_SSL('smtp.gmail.com',465,timeout=12,context=ssl.create_default_context()) as c:\n c.login(os.environ['GMAIL_USER'],os.environ['GMAIL_APP_PASSWORD'])"],{timeout:18000,env:{GMAIL_USER:user,GMAIL_APP_PASSWORD:password}})
}
const emailConfig=()=>db.prepare('SELECT recipient,enabled,status FROM email_config WHERE id=1').get()||{recipient:'',enabled:0,status:''}
const mailScript=`import smtplib,ssl,os,sys
from email.message import EmailMessage
m=EmailMessage()
m['From']=os.environ['GMAIL_USER']
m['To']=sys.argv[1]
m['Subject']='Hệ thống quản lý kho dược liệu · Cảnh báo'
m.set_content(sys.argv[2])
with smtplib.SMTP_SSL('smtp.gmail.com',465,timeout=12,context=ssl.create_default_context()) as c:
 c.login(m['From'],os.environ['GMAIL_APP_PASSWORD'])
 c.send_message(m)`
function notify(msg){
 const mail=emailConfig()
 if(mail.enabled&&mailReady()){

  execFile('/usr/bin/python3',['-c',mailScript,mail.recipient,msg],{timeout:25000,env:{GMAIL_USER:sender.user,GMAIL_APP_PASSWORD:sender.password}},err=>{
   db.prepare('UPDATE email_config SET status=? WHERE recipient=?').run((err?'Gửi lỗi':'Đã gửi')+' · '+new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),mail.recipient)
  })
 }

 if(!topic)return
 execFile('aws',['sns','publish','--topic-arn',topic,'--message',msg],{timeout:15000},err=>{if(err)console.warn('SNS delivery failed')})
}
setInterval(()=>{if(last&&!stale&&Date.now()-last>90000){notify('Hệ thống quản lý kho dược liệu: Mất dữ liệu trên 90 giây');stale=true}},15000)
function historyRow(ts,a){
 const row=[ts,a.valid?a.t:null,a.valid?a.h:null,a.level,a.ma,a.alarm,a.duty,a.wifi&&a.rssi<0?a.rssi:null,a.lte&&a.csq>=0&&a.csq<=31?a.csq:null]
 row.push(a.fc??null,a.forecastAge??null,{fw:a.fw,lock:a.lock,limit:a.limit,runSec:a.runSec,maxMA:a.maxMA,minMA:a.minMA})
 return row
}
createServer({keepAliveTimeout:35000},async(req,res)=>{
 const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 try{
 const url=new URL(req.url,'http://localhost'),path=url.pathname,now=Date.now()
 if(path==='/'&&req.method==='GET'){res.writeHead(200,{'Content-type':'text/html; charset=utf-8','X-Frame-Options':'DENY','Cache-Control':'no-store'});return res.end(html)}
 const ota=/^\/ota\/([1-9]\d{0,5})\.bin$/.exec(path)
 const readOnly=!!viewer&&req.method==='GET'&&['/api/state','/api/export','/api/hydro','/api/tide'].includes(path)&&auth(req.headers['x-key'],viewer)
 if(!readOnly&&!auth(req.headers['x-key'],ota||path==='/ingest'?device:admin))return send({},401)
 if(ota){
  if(req.method!=='GET'||Number(ota[1])!==currentRelease())return send({},404)
  const image=readFileSync(otaDir+'/'+ota[1]+'.bin')
  transferUntil=now+360000
  transferVersion=Number(ota[1])
  res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'private, no-store','Content-Length':image.length})
  return res.end(image)
 }
 if(req.method==='GET'&&path==='/api/tide'){
  const date=url.searchParams.get('date')||''
  if(!/^\d{8}$/.test(date))return send({error:'Ngày không hợp lệ'},400)
  try{return send({date,values:await getTide(date,url.searchParams.get("station")||"saigon")})}
  catch{return send({error:'Không lấy được bảng thủy triều đúng ngày'},502)}
 }
 if(req.method==='GET'&&path==='/api/hydro'){
  if(!hydroCache||now-hydroCachedAt>900000){
   const response=await fetch('https://data.bop.ink/api/v1/datasets/vn.khi-tuong-thuy-van.song-ho-quan-trac-thuy-van.muc-nuoc-va-luu-luong-cac-song-chinh.json',{signal:AbortSignal.timeout(8000),redirect:'error'})
   if(!response.ok)throw Error('Hydrology source unavailable')
   const raw=await response.json()
   if(!Array.isArray(raw.data?.records))throw Error('Invalid hydrology response')
   const records=raw.data.records.flatMap(r=>{
    if(r.indicator!=='Mực nước'||!['m','cm'].includes(r.unit)||!Number.isFinite(r.value)||!r.station||!r.geography)return []
    const stamp=String(r.observation_date||'').match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(?::\d{2})?)?$/)
    const time=stamp?.[2]||String(r.period||'').match(/^(\d{2}:\d{2})(?:$|\s)/)?.[1]
    if(!stamp||!time||!Number.isFinite(Date.parse(stamp[1]+'T'+time+':00+07:00')))return []
    return [{station:String(r.station).slice(0,100),name:String(r.name||r.station).slice(0,160),region:String(r.geography).replace(/,\s*Việt Nam$/i,'').slice(0,100),value:r.unit==='cm'?r.value/100:r.value,date:stamp[1],time}]
   })
   hydroCache={records,updated:raw.freshness?.lastUpdated||null}
   hydroCachedAt=now
  }
  return send(hydroCache)
 }
 if(req.method==='GET'&&path==='/api/email')return send({...emailConfig(),mailReady:mailReady(),sender:sender.user})
 if(req.method==='GET'&&path==='/api/operations'){
  return send(db.prepare('SELECT ts,cmd,result FROM operations ORDER BY ts DESC LIMIT 30').all())
 }
 if(req.method==='GET'&&path==='/api/state'){
  let rows=db.prepare('SELECT ts,body FROM sample ORDER BY ts DESC LIMIT 180').all().reverse()
  if(!rows.length)return send({empty:true},200)
  const row=rows.at(-1)
  return send({...JSON.parse(row.body),scheduleUntil:db.prepare('SELECT untilMs FROM sound_schedule WHERE singleton=1').get()?.untilMs||0,remote:true,readOnly,downloading:transferUntil>now?transferVersion:0,age:Math.max(0,Math.floor((now-row.ts)/1000)),history:rows.map(({ts,body})=>{let a=JSON.parse(body);return historyRow(ts,a)})})
 }
 if(req.method==='GET'&&path==='/api/export'){
  const start=Number(url.searchParams.get('start')??now-86400000),end=Number(url.searchParams.get('end')??now)
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start||end-start>31*86400000)return send({},400)
  let list=db.prepare("SELECT ts,body FROM sample WHERE ts BETWEEN ? AND ? ORDER BY ts").all(start,end)
  return send(list.map(({ts,body})=>historyRow(ts,JSON.parse(body))))
 }
 if(req.method!=='POST')return send({},404)
 let body='';for await(const chunk of req){body+=chunk;if(body.length>8192)return send({},413)}
 // Firmware 5 emits PWM first, then humidity forecast, both under ph.
 if(path==='/ingest'&&/"fw"\s*:\s*5\s*,/.test(body)&&(body.match(/"ph"\s*:/g)||[]).length===2)
  body=body.replace(/"ph"\s*:/,'"pHigh":')
 const a=JSON.parse(body)
 if(path==='/ingest'){
  if(!a||typeof a!=='object'||Array.isArray(a)||Object.entries(a).some(([k,v])=>!['mv','wet','wet60','fc'].includes(k)&&!Number.isFinite(v))||!Array.isArray(a.mv)||a.mv.length!==5||!Array.isArray(a.wet)||a.wet.length!==3||!a.wet.every(Number.isFinite)||('fc' in a&&(!Array.isArray(a.fc)||a.fc.length!==75||!a.fc.every(Number.isFinite)))||("wet60" in a&&(!Array.isArray(a.wet60)||a.wet60.length!==3||!a.wet60.every(Number.isFinite)))||!['up','t','h','level','alarm','ma','duty'].every(k=>Number.isFinite(a[k]))||!a.mv.every(Number.isFinite))return send({},400)
  if('boot' in a&&![a.boot,a.seq].every(n=>Number.isSafeInteger(n)&&n>0))return send({},400)
  const ts=Math.max(now,last+1)
  if(!db.prepare('INSERT OR IGNORE INTO sample VALUES(?,?)').run(ts,body).changes)return send({cmd:null,duplicate:true})
  db.prepare('DELETE FROM sample WHERE ts<?').run(now-30*86400000)
  if(a.fw>=5&&Number.isInteger(a.receipt)&&a.receipt)db.prepare('UPDATE operations SET result=? WHERE id=? AND result=0').run(Math.sign(a.receipt),Math.abs(a.receipt))
  const schedule=db.prepare('SELECT * FROM sound_schedule WHERE singleton=1').get()
  if(schedule&&!schedule.active&&a.receipt===schedule.request)db.prepare('UPDATE sound_schedule SET active=1 WHERE singleton=1').run()
  if(schedule&&!schedule.active&&a.receipt===-schedule.request)db.exec('DELETE FROM sound_schedule')
  last=ts;stale=false;transferUntil=0
  if(a.alarm&&(((a.alarm&72)&~previous)||now-notified>900000||((a.alarm&12)&~previous)&&now-notified>60000)){
   notify('Hệ thống quản lý kho dược liệu: '+alarmMessage(a.alarm,a)+ (a.valid?' '+a.t.toFixed(1)+' C '+a.h.toFixed(1)+' %RH':''));notified=now
  }
  previous=a.alarm
  const q=pending;pending=null
  const due=db.prepare('SELECT * FROM sound_schedule WHERE singleton=1 AND active=1 AND untilMs<=?').get(now)
  if(due&&!q&&a.field===1&&a.otaStatus===0){
   const id=Math.floor(Math.random()*2147483646)+1
   db.prepare('INSERT OR REPLACE INTO operations VALUES(?,?,?,0)').run(id,now,'sound')
   db.exec('DELETE FROM sound_schedule')
   return send({cmd:'sound',on:due.restore,id,ttl:30000})
  }
  const cmd=q?.until>now&&(!q.boot||q.boot===a.boot)?q.cmd:null
  if(cmd&&a.fw>=5)return send({...q.params,cmd,id:q.id,ttl:q.until-now})
  const version=currentRelease()
  if(!cmd&&(a.netCheck===1||a.field===1&&a.auto===0&&!a.manual&&a.test===0&&a.arm===0)&&a.duty===0&&Number.isInteger(a.fw)&&a.fw>0&&a.fw<version&&a.otaStatus===0)return send({cmd,ota:version})
  return send({cmd})
 }
 if(path==='/api/email'){
  if(a.recipient!==''&&!emailValid(a.recipient))return send({ok:false},400)
  const user=typeof a.sender==='string'?a.sender.trim():sender.user
  const password=typeof a.password==='string'?a.password.replace(/\s/g,''):''
  if(user!==sender.user||password){
   if(!emailValid(user)||!/^[a-zA-Z0-9]{16}$/.test(password))return send({ok:false,error:'Nhập Gmail gửi và mật khẩu ứng dụng 16 ký tự'},400)
   try{await verifySender(user,password)}catch{return send({ok:false,error:'Không đăng nhập được Gmail. Kiểm tra mật khẩu ứng dụng và kết nối SMTP.'},400)}
   const next={user,password}
   writeFileSync(mailFile+'.tmp',JSON.stringify(next),{mode:0o600})
   renameSync(mailFile+'.tmp',mailFile)
   sender=next
  }
  db.prepare("INSERT OR REPLACE INTO email_config VALUES(1,?,?,'')").run(a.recipient,a.recipient?1:0)
  return send({ok:true,mailReady:mailReady()})
 }
 if(path==='/api/email/test'){
  const mail=emailConfig()
  if(!mailReady()||!mail.enabled||!emailValid(mail.recipient))return send({ok:false,error:'Hãy lưu Gmail gửi và email nhận trước.'},400)
  try{
   await runMail('/usr/bin/python3',['-c',mailScript,mail.recipient,'Đây là email thử từ hệ thống giám sát kho. Cấu hình gửi email đã hoạt động.'],{timeout:25000,env:{GMAIL_USER:sender.user,GMAIL_APP_PASSWORD:sender.password}})
   return send({ok:true})
  }catch{return send({ok:false,error:'Gửi thất bại. Kiểm tra tài khoản gửi và kết nối mạng.'},502)}
 }
 if(path==='/api/operations/clear'){db.prepare('DELETE FROM operations').run();return send({ok:true})}
 if(path==='/api/cmd'){
  const {cmd}=a
  const row=db.prepare("SELECT ts,body FROM sample ORDER BY ts DESC LIMIT 1").get()
  const s=row&&JSON.parse(row.body),v5=s?.fw>=5&&s.field===1
  const deny=()=>send({ok:false},403)
  const params={}
  const ranges={sound:{on:[0,1]},manual:{pwm:[50,100],seconds:[1,30]},policy:{pl:[50,100],pm:[50,100],ph:[50,100],start:[2,3],limit:[5,s?.fw>=9?90:60],rest:[2,300],mask:[0,63]}}
  if(s?.fw>=9)ranges.policy.extraSec=[0,3]
  const v6=v5&&s.fw>=6
  if(v6){
   ranges.manual={pwm:[1,100],seconds:[1,60]}
   ranges.config={minMA:[1,39],maxMA:[2,325],runSec:[5,120],zeroMV:[0,40],delaySec:[1,3600]}
   ranges.smsTarget={number:[0,999999999]}
  }
  if(!(s?.fw>=8&&cmd==='signalCheck')&&!(v6&&['config','smsTarget'].includes(cmd))&&!['stop','mute','auto','reset'].includes(cmd)&&!(v5&&['grant','revoke','sound','manual','policy'].includes(cmd)))return deny()
  if(s?.fw>=7&&(['grant','revoke'].includes(cmd)||cmd!=='stop'&&s.restoring||['auto','manual'].includes(cmd)&&!s.permit))return deny()
  if(!['stop','revoke','mute'].includes(cmd)){
   if(!s||now-row.ts>30000||s.field!==1||s.otaStatus!==0||transferUntil>now)return deny()
   if(!['sound','smsTarget','signalCheck'].includes(cmd)){
    if(s.duty!==0||s.manual||s.auto!==0&&!(s.fw>=7&&cmd==='manual')||s.level<0||s.valid!==1||!(s.ma>=0&&s.ma<40))return deny()
    if(!(s.arm>0)&&!(v5&&s.permit===1&&['auto','manual','policy','config'].includes(cmd)))return deny()
    if(cmd!=='reset'&&(s.lock!==0||!s.runSec))return deny()
    if(cmd==='manual'&&(s.permit!==1||s.level<1||a.seconds>s.limit))return deny()
   }
   for(const [k,[lo,hi]] of Object.entries(ranges[cmd]||{})){
    if(!Number.isInteger(a[k])||a[k]<lo||a[k]>hi)return deny()
    params[k]=a[k]
   }
   if(cmd==='smsTarget'&&a.number!==0&&!/^[35789][0-9]{8}$/.test(String(a.number)))return deny()
   if(cmd==='config'){
    for(const [key,[min,max]] of Object.entries({low:[-30,70],high:[-29,85],rhLow:[0,99],rhHigh:[1,100],offsetT:[-5,5],offsetH:[-15,15]})){
     if(!Number.isFinite(a[key])||a[key]<min||a[key]>max)return deny()
     params[key]=Math.round(a[key]*10)/10
    }
    if(params.low>=params.high||params.rhLow>=params.rhHigh||a.minMA>=a.maxMA||a.runSec<s.limit)return deny()
   }
   if(cmd==='policy'&&(a.pl>a.pm||a.pm>a.ph||a.limit>s.runSec))return deny()
  }
  if(cmd==='mute'&&v5)params.seconds=[1800,3600].includes(a.seconds)?a.seconds:300
  if(pending?.until>now&&!['stop','revoke'].includes(cmd))return send({ok:false})
  db.prepare('DELETE FROM operations WHERE ts<?').run(now-30*86400000)
  let id
  do{id=Math.floor(Math.random()*2147483646)+1}while(db.prepare('SELECT id FROM operations WHERE id=?').get(id)||Math.abs(s?.receipt)===id)
  db.prepare('INSERT INTO operations VALUES(?,?,?,0)').run(id,now,cmd)
  if(cmd==='sound'){
   if(a.duration!==undefined&&(!Number.isInteger(a.duration)||a.duration<60||a.duration>86400))return deny()
   db.exec('DELETE FROM sound_schedule')
   if(a.duration)db.prepare('INSERT INTO sound_schedule VALUES(1,?,?,?,0)').run(now+a.duration*1000,Number(!!s.buzzer),id)
  }
  pending={cmd,params,id,boot:['stop','mute','revoke'].includes(cmd)?0:s.boot,until:now+30000}
  return send({ok:true,queued:true,...(v5?{id}:{})})
 }
 return send({},403)
 }catch{send({},400)}
}).listen(Number(process.env.PORT||8787),'127.0.0.1',()=>console.log('R12 127.0.0.1'))
