
const $=id=>document.getElementById(id),demo=location.protocol==='file:',num=(x,n=1)=>Number.isFinite(x)?x.toFixed(n).replace('.',','):'—',clock=x=>new Date(x).toLocaleTimeString('vi-VN'),fmt=x=>new Date(x).toLocaleString('vi-VN')

let soundDraft=null, lastStateAt=0, pollFailedAt=0
let editing6=false,waiting5,loaded5=false,S,rows=[],lastAlarm=-1,token='',busy=false,noticeTimer,unlocked=false,active=0,muteTimer,simTimeout
const fields={low:'Tối thiểu °C',high:'Tối đa °C',rhLow:'Tối thiểu %RH',rhHigh:'Tối đa %RH',offsetT:'Bù nhiệt °C (±5)',offsetH:'Bù ẩm %RH (±15)',delaySec:'Trễ báo môi trường (s)',zeroMV:'TP604 lúc nghỉ (mV)',minMA:'Dòng tối thiểu (mA)',maxMA:'Dòng tối đa (≤450 mA)',runSec:'Chạy tối đa (≤120 s)'}
$('fields').innerHTML=Object.entries(fields).map(([k,l])=>'<label>'+l+'<input required type="number" step="'+(['low','high','rhLow','rhHigh','offsetT','offsetH'].includes(k)?'0.1':'1')+'" id="'+k+'"></label>').join('')
const points=[['TP101','Sau bảo vệ',0,15],['TP103','5,724–6,240 V',5.724,6.240],['TP107','4,563–4,970 V',4.563,4.97],['TP105','3,199–3,440 V',3.199,3.44],['TP607','Đỉnh + sai số ≤5 V',0,5],['J601','Đỉnh + sai số ≤5 V',0,5]]
$('checks').innerHTML=points.map(([id,l])=>'<div class="row tile"><b>'+id+'</b><small>'+l+'</small><i></i><input type="number" min="0" step="any" style="width:82px" placeholder="V" id="p'+id+'" oninput="check()"><span id="v'+id+'"></span></div>').join('')
function check(){for(let [id,l,a,b] of points){let v=$('p'+id).value;$('v'+id).textContent=!v?'':id==='TP101'?'So J101':(+v>=a&&+v<=b&&+v>0)?'Trong dải':'Kiểm tra'}}
function tab(i){active=i;$('heading').textContent=document.querySelectorAll('nav button')[i].title;document.querySelector('#welcome h2').textContent=$('heading').textContent
 document.querySelector('#welcome .weather').hidden=i!==0
 document.body.classList.remove('open');if($('mode5'))updateBoot();if(i===3&&S)table(0);document.querySelectorAll('section').forEach((s,j)=>s.hidden=i!==j);document.querySelectorAll('nav button').forEach((s,j)=>s.classList.toggle('sel',i===j));window.scrollTo(0,0);if(i===0)redraw();updateOffline()}
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').hidden=true,3800)}
function fill(){editing6=false;if(!S)return;for(let k in fields)$(k).value=S[k];$('buzzer').checked=!!S.buzzer}
function alarms(a,s=S){return alarmMessage(a,s)}
function line(k,v){return '<div class="row tile"><span class="sub">'+k+'</span><i></i><b>'+v+'</b></div>'}
function metric(k,v,u,h){return '<article><div class="sub">'+k+'</div><div class="num">'+v+' <span>'+u+'</span></div><small>'+h+'</small></article>'}
function render(){
 let s=S,stale=isOffline(),lock=['Không khóa','Lỗi cảm biến / phao','Quá dòng','Quá thời gian','Thiếu dòng'][s.lock],arm=s.permit?'Quyền từ xa đang bật':s.arm?'Đã xác nhận · '+s.arm+' s':'Giữ BOOT 2 giây khi bo đang chạy để cho phép một lệnh trong 60 giây. Không nhấn RESET.',r=['Tắt','Đợi AT','Đợi mạng','Đã đăng ký','Mở PPP','4G có IP'][s.radio]|| (s.radio===-2?'Kiểm tra SIM':'Không thấy AT')
 $('stamp').textContent=new Date().toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · Cập nhật '+clock(rows.at(-1)[0])
 document.body.classList.toggle('viewOnly',!!s.readOnly)
 $('log5').hidden=!s.remote||s.readOnly
 $('risk5').textContent=diagnosis5(s,rows)
 const ready5=s.fw>=5&&s.field&&!s.netCheck&&!s.monitor
 $('ops').hidden=$('audio5').hidden=!ready5
 if(ready5){
  if($('scheduleStatus')){
   const mode=soundDraft??(s.buzzer?'on':'off')
   
   document.querySelector('.soundSwitch').classList.toggle('on',mode==='on')
   document.querySelectorAll('[data-sound]').forEach(b=>{b.classList.toggle('selected',b.dataset.sound===mode);b.setAttribute('aria-pressed',String(b.dataset.sound===mode));b.disabled=!!s.readOnly||stale})
   $('scheduleStatus').textContent=s.scheduleUntil>Date.now()?'AWS dự kiến đổi còi lúc '+fmt(s.scheduleUntil):''
  }
  if(!loaded5)read5()
  if(s.remote&&s.fw>=6&&!s.readOnly){
   $('power5').min=1
   $('sec5').max=Math.min(s.limit,s.runSec,60)
   $('durationLabel6').textContent='Thời gian (1–'+$('sec5').max+' giây)'
  }
  $('limits5').textContent='Cấu hình trên bo · Khởi động tại '+(s.start===3?'HIGH':'MID')+' · LOW '+s.pl+'% · MID '+s.pm+'% · HIGH '+s.pHigh+'% · '+(s.fw>=10?'Cảnh báo sau '+s.limit+' s · Dừng bảo vệ sau '+s.runSec:'Tối đa '+s.limit)+' s · Nghỉ '+s.rest+' s. '+(s.extraSec?'Chạy thêm tối đa '+s.extraSec+' s sau khi LOW hạ.':'Dừng khi LOW hạ.')
  
  const off=!s.auto&&!s.duty&&!s.lock&&!stale&&s.valid&&s.otaStatus===0
  $('grant5').disabled=!off||!s.arm||s.permit
  $('revoke5').disabled=!s.permit
  $('save5').disabled=!off||!(s.arm||s.permit)
  $('manual5').disabled=!off||!s.permit||s.level<1
  if(!s.remote)$('session5').textContent=(s.permit?'Đã cấp quyền đến khi khởi động lại':'Dừng bơm, giữ BOOT 2–3 giây rồi chọn Cho phép từ xa')+' · '+(s.manual?'Thủ công · còn '+s.remain+' s tại mẫu gần nhất':s.auto?'AUTO':'OFF')
  $('sound5').textContent=s.buzzer?s.mute?'Tạm im '+s.mute+' s':'Đã bật còi tự động':'Còi đã tắt'
  if(waiting5&&(Math.abs(s.receipt)===waiting5.id||Date.now()>waiting5.until)){
   const msg=Math.abs(s.receipt)!==waiting5.id?'Chưa có xác nhận lệnh '+waiting5.name:s.receipt>0?'Bo đã chấp nhận lệnh '+waiting5.name:'Bo từ chối lệnh '+waiting5.name; $('ack').textContent=msg;toast(msg)
   if(s.receipt===waiting5.id&&waiting5.name==='hiệu chỉnh')fill()
   if(s.receipt===waiting5.id&&waiting5.name==='còi')soundDraft=null
   waiting5=null
  }
 }
 $('connection').hidden=!stale;$('connection').textContent='Mất cập nhật · số liệu cũ '+s.age+' giây'
 $('remoteNote').hidden=!s.remote||!$('mode5')
 $('link').textContent=demo?'Mô phỏng':s.remote?'Máy chủ · '+s.age+' s':'Wi-Fi trực tiếp'
 $('banner').hidden=!s.alarm;$('banner').textContent=alarms(s.alarm)
 if(s.alarm&&lastAlarm!==alarms(s.alarm)&&!stale&&'Notification'in window&&Notification.permission==='granted')try{new Notification(demo?'Hệ thống quản lý kho dược liệu · Mô phỏng':'Hệ thống quản lý kho dược liệu',{body:alarms(s.alarm)})}catch{}
 lastAlarm=alarms(s.alarm)
 $('metrics').innerHTML=metric('Nhiệt độ',s.valid?num(s.t):'—','°C',num(s.low)+' – '+num(s.high)+' °C')+metric('Độ ẩm',s.valid?num(s.h):'—','%RH',num(s.rhLow,0)+' – '+num(s.rhHigh,0)+' %RH')+metric('Mực nước',['Dưới LOW','LOW','MID','HIGH'][s.level]||'Lỗi','',s.level<0?'Kiểm tra dây và thứ tự':'3 phao · ADC1')+metric('Bơm',s.duty,'%',num(s.ma<0?null:s.ma,0)+' mA · '+(s.auto?'Tự động':s.test?'Tải thử':'Nghỉ'))
 const pinOrder=s.harness===1?[2,1,0]:[0,1,2]
 $('floats').innerHTML=pinOrder.map((pin,i)=>{
  const v=s.mv[pin],closed=v>=350&&v<=950,open=v>=1300&&v<=2300
  const state=v<0?'Lỗi ADC':v<180?'Chập':v>2700?'Đứt dây':!closed&&!open?'Ngoài vùng':(s.harness===1||s.harness===2?open:closed)?'Vượt ngưỡng':'Dưới ngưỡng'
  return line(['LOW','MID','HIGH'][i]+' · J'+(502+pin),num(v,0)+' mV · '+state)
 }).join('')
 $('health').innerHTML=line('Đường truyền',s.wifi?'Wi-Fi':s.ppp?'4G':'Tại chỗ')+line('A7680C',r)+line('Đồng bộ',s.cloud===1?'Đã gửi':s.cloud===-2?'Chờ giờ mạng':s.cloud<0?'Lỗi HTTPS':'Chưa gửi')+line('Hoạt động',Math.floor(s.up/60)+' phút')
 renderForecast(s)
 $('pins').innerHTML=line('TP604 · ADC',s.mv[3]+' mV')+line('USB · GPIO4',s.mv[4]+' mV')+line('SHT30',s.valid?'CRC hợp lệ':'Kiểm tra I²C')+line('RAM trống',Math.floor(s.heap/1024)+' KiB')
 $('pump').innerHTML=line('Phiên bản',s.field?'Vận hành':s.realBench?'Thử bơm thật tại tiệm':'Thử tải')+line('Bảo vệ',lock)+line('PWM',s.duty+'%')+line('Dòng',s.ma+' mA')+(ready5?'':'<p>'+arm+'</p>')
 $('bench').innerHTML='<p>'+arm+'</p>'+line('PWM · dòng',s.duty+'% · '+s.ma+' mA')+line('Khóa',lock)
 $('radio').innerHTML=line('Wi-Fi',s.wifi&&s.rssi<0?s.rssi+' dBm':'—')+line('LTE',r)+line('CSQ',s.csq<0?'—':s.csq+'/31')+line('SMS',!s.smsEnabled?'Tắt':s.sms>0?'Modem đã nhận':s.sms<0?'Lỗi / chờ':'Sẵn sàng')+line('Cuộc gọi',!s.callEnabled?'Tắt':s.call>0?'Đã yêu cầu gọi':s.call<0?'Lỗi':'Sẵn sàng')
 $('lteBtn').textContent=s.lte?'Tắt LTE':'Bật LTE'
 $('events').innerHTML=rows.filter((r,i)=>!i||r[5]!==rows[i-1][5]||r[11]?.lock!==rows[i-1][11]?.lock).reverse().map(r=>'<div class="alarmEntry"><time>'+fmt(r[0])+'</time><div class="alarmLabels">'+(alarms(r[5],r[11]||{}).split(' · ').filter(Boolean).map(label=>'<span class="alarmLabel '+(label.startsWith('Nhiệt')?'temperature':label.startsWith('Độ ẩm')?'humidity':'other')+'">'+label+'</span>').join('')||'<span class="alarmLabel normal">Bình thường</span>')+'</div></div>').join('')
 $('alerts').innerHTML=line('Thông báo trình duyệt',typeof Notification==='undefined'?'Không hỗ trợ':Notification.permission==='granted'?'Đã cấp quyền':Notification.permission==='denied'?'Đã chặn':'Chưa cấp quyền')
 document.querySelectorAll('.local,#settings input').forEach(b=>b.disabled=!!s.remote)
 document.querySelectorAll('[data-c^=test]').forEach(b=>b.disabled=!!(s.remote||s.field||!s.arm||s.lock||s.test||(s.realBench&&!s.realReady)))
 document.querySelector('[data-c=reset]').disabled=!!((s.remote&&(!s.field||!s.arm||stale))||!s.lock||s.duty||(!s.realBench&&s.level<0)||s.ma<0)
 document.querySelector('[data-c=auto]').disabled=!!((s.remote&&stale)||!s.field||(!s.arm&&!s.permit)||s.lock||!s.runSec||s.auto||s.otaStatus!==0||!s.valid||s.level<0||s.ma<0||s.ma>=40)
 dashboard()
 document.body.classList.toggle('cloud',!!s.remote)
 document.body.classList.toggle('locked',!!(s.remote&&s.netCheck))
 $('sensorLive').hidden=!s.remote
 if(s.remote){
  if(!editing6)fill()
  const fw=s.fw?'v'+s.fw:'Chưa hỗ trợ OTA'
  const ota=s.downloading?'Đang chờ bo xác nhận v'+Number(s.downloading):s.otaStatus===1?'Đang xác nhận kết nối':s.otaStatus===-2?'Đã chặn bản từng lỗi':s.otaStatus<0?'Cập nhật lỗi · giữ bản hiện tại':s.fw&&(s.netCheck||s.field)?'Tự động qua Wi-Fi hoặc 4G':'Chưa bật'
  if(!$('mode5')&&!ready5){
  $('remoteNote').textContent=(stale?'Dữ liệu cũ':s.ppp&&!s.wifi?'4G · PPP':'Wi-Fi')+' · '+fw+(s.netCheck?' · Giám sát từ xa · Bơm và còi đang khóa':' ')
  if(s.readOnly)$('remoteNote').textContent=fw+' · Chỉ xem'
  else if(s.permit)$('remoteNote').textContent=fw+' · Đã cho phép điều khiển từ xa trong phiên này'
  if(s.downloading)$('remoteNote').textContent='AWS đã nhận yêu cầu tải v'+Number(s.downloading)+' · Đang chờ dữ liệu mới. Giữ nguồn ổn định.'
  }
  $('health').innerHTML+=line('Firmware',fw)+line('Cập nhật OTA',ota)
  $('sensorLive').innerHTML='<div class="grid"><article><h2>Mực nước</h2>'+$('floats').innerHTML+'</article><article><h2>Nhiệt độ và độ ẩm</h2>'+line('SHT30',s.valid?'Đọc thành công':'Mất tín hiệu')+line('Nhiệt độ',s.valid?num(s.t)+' °C':'—')+line('Độ ẩm',s.valid?num(s.h)+' %RH':'—')+'</article></div>'
  if(ready5)refreshLayout(s)
  if(ready5&&s.fw>=6&&!s.readOnly)settings6(s)
  if(s.netCheck){
   $('pump').innerHTML=line('Chế độ','Khóa đầu ra')+line('PWM',s.duty+'%')
   
  }
 }
 if(s.monitor){
  $('link').textContent='Giám sát · chỉ đọc'
  document.querySelectorAll('#pumpBox,.stop,.weather,#tideCard,#hydroCard,.weatherForecast,[data-c],#settings button').forEach(el=>el.hidden=true)
  document.querySelectorAll('#settings input').forEach(el=>el.disabled=true)
  if(!s.bench)$('metrics').children[2].outerHTML=metric('Wi-Fi',s.wifi?s.rssi:'—','dBm',s.wifi?'Đã kết nối':'Mất liên kết')
  $('metrics').children[3].outerHTML=metric('Mẫu SHT30',s.seq,'',s.errors+' lần đọc lỗi')
  if(!s.bench)$('floats').textContent='Không lấy mẫu trong phiên giám sát.'
  $('pump').textContent='Đầu ra đã khóa.'
  $('pins').innerHTML=line('SHT30',s.valid?'CRC hợp lệ':'Kiểm tra I²C')+line('RAM trống',Math.floor(s.heap/1024)+' KiB')
 }
}
async function api(path,obj){
 let res=await fetch('/api/'+path,{method:obj?'POST':'GET',headers:{'X-Key':token,'Content-Type':'application/json'},body:obj?JSON.stringify(obj):undefined,cache:'no-store',signal:AbortSignal.timeout(path==='email/test'?30000:path==='email'&&obj?22000:6000)})
 if(!res.ok)throw Error(res.status===401?'Khóa không đúng':'Không truy cập được bo hoặc máy chủ')
 return await res.json()
}
async function poll(){
 if(busy||!token||demo)return
 busy=true
 try{
 const v=await api('state')
 if(v.empty){pollFailedAt ||= Date.now();updateOffline();$('error').textContent='Chưa nhận được dữ liệu từ bo. Đang chờ…';return}
 S=v;lastStateAt=Date.now();pollFailedAt=0;rows=v.history||rows.concat([[Date.now(),v.valid?v.t:null,v.valid?v.h:null,v.level,v.ma,v.alarm,v.duty,v.wifi&&v.rssi<0?v.rssi:null,v.lte&&v.csq>=0&&v.csq<=31?v.csq:null,v.fc||null,v.forecastAge,{fw:v.fw,lock:v.lock,limit:v.limit,runSec:v.runSec,maxMA:v.maxMA,minMA:v.minMA}]]).slice(-180)
 if(!unlocked){unlocked=true;$('login').close();fill()}
 render();updateOffline()
 }catch(e){pollFailedAt ||= Date.now();updateOffline();$('error').textContent=e.message;if(S)forecastPanel()}
 finally{busy=false}
}
async function cmd(c,data={}){
 if(!S||S.monitor||S.readOnly||isOffline()||pollFailedAt)return
 if(c.startsWith('test')&&!confirm(S.realBench?'Đã kiểm nguồn, giới hạn dòng và điện áp bơm, có thợ giám sát? Thử bỏ qua phao và SHT30.':'Đã tháo bơm thật, chỉ còn điện trở 24 Ω ≥2 W tại J601?'))return
 if(c==='grant'&&!confirm('Cho phép điều khiển bơm từ xa đến khi thu hồi quyền, khóa lỗi hoặc khởi động lại?'))return
 if(c==='reset'&&!confirm('Bạn đã xử lý nguyên nhân gây khóa bơm? Sau khi xóa khóa, bơm ở OFF.'))return
 if(c==='auto'&&!confirm('Bật chế độ bơm tự động? Bơm có thể chạy ngay nếu nước đã đạt mức khởi động.'))return
 if(c==='lte'&&!S.lte&&!confirm('Đã xác nhận nguồn 6 V, chiều UART, SIM và anten?'))return
 if(demo){
  if(c==='config'){
   if(data.low>=data.high||data.rhLow>=data.rhHigh||data.runSec>120||data.maxMA>450||data.delaySec<1)return toast('Kiểm tra lại ngưỡng')
   Object.assign(S,data)
  }
  if(c==='lte'){S.lte=+!S.lte;S.radio=S.lte?3:0}
  if(c==='mute'){S.mute=300;clearTimeout(muteTimer);muteTimer=setTimeout(()=>{S.mute=0;render()},300000)}
  if(c==='stop'||c.startsWith('test')){
   clearTimeout(simTimeout);S.duty=S.test=c==='stop'?0:c==='test'?data.pwm:c==='test50'?50:100;S.ma=S.duty*1.98;S.mv[3]=Math.round(S.ma*2)
   if(S.duty)simTimeout=setTimeout(()=>cmd('stop'),10000)
  }
  $('ack').textContent='Lệnh mô phỏng · '+clock(Date.now());render();toast(c==='beep'?'Mô phỏng thử còi 0,9 giây':'Mô phỏng · Không gửi tới bo');return
 }
 $('ack').textContent='Đang gửi lệnh…';try{let v=await api('cmd',{cmd:c,...data});if(v.id)waiting5={id:v.id,name:({signalCheck:'kiểm tra tín hiệu 4G',smsTarget:'cài đặt SMS',config:'hiệu chỉnh',manual:'chạy tay',auto:'AUTO',stop:'dừng bơm',grant:'cấp quyền',revoke:'thu hồi quyền',policy:'cấu hình bơm',sound:'còi',mute:'im còi',reset:'xóa khóa'})[c]||c,until:Date.now()+75000};$('ack').textContent=(v.queued?'Đã xếp lệnh, chưa xác nhận':v.ok?'Bo đã nhận':'Bị từ chối')+' · '+clock(Date.now());toast(v.queued?'Đã xếp lệnh 30 s. Kiểm tra trạng thái bo.':v.ok?'Đã nhận lệnh':'Từ chối · kiểm tra chế độ, khóa và ngưỡng');await poll()}catch(e){$('ack').textContent='Chưa xác nhận lệnh';toast('Chưa xác nhận lệnh. Kiểm tra bo trực tiếp.')}
}
for(let el of document.querySelectorAll('[data-c]'))el.onclick=()=>cmd(el.dataset.c)
$('settings').onsubmit=e=>{e.preventDefault();let data={buzzer:+$('buzzer').checked};for(let k in fields)data[k]=+$(k).value;if(S.remote){
 if(data.low>=data.high||data.rhLow>=data.rhHigh||data.minMA>=data.maxMA||data.runSec<S.limit)return toast('Kiểm tra thứ tự ngưỡng và giới hạn thời gian')
 if(!confirm('Lưu ngưỡng và hiệu chỉnh trên bo? Thay đổi độ bù nhiệt hoặc ẩm sẽ xóa dữ liệu học dự báo trên bo.'))return
 delete data.buzzer
}cmd('config',data)}
$('loginForm').onsubmit=e=>{e.preventDefault();token=$('key').value.trim();$('key').value='';poll()}
function logout(){token='';location.reload()}
async function notify(){if(!('Notification'in window)||!window.isSecureContext)return toast('Cần HTTPS và trình duyệt hỗ trợ');toast(await Notification.requestPermission())}
function download(name,lines){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}));a.download=(demo?'MO-PHONG-':'R12-')+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function exportChecks(){download('kiem-tra',[['point','V','result'],...points.map(([id])=>[id,$('p'+id).value,$('v'+id).textContent])])}
function scenario(i){
 clearTimeout(simTimeout);let t=i===1?31.2:24.6,h=i===1?78.5:61.8,level=[1,1,3,-1,1][i]
 S={low:15,high:30,rhLow:30,rhHigh:70,offsetT:0,offsetH:0,delaySec:60,minMA:0,maxMA:0,runSec:0,zeroMV:0,buzzer:0,up:7800,alarm:[0,48,4,2,1][i],valid:i!==4,t,h,level,harness:1,mv:[i===2?1792:585,i===2?1781:i===3?3070:558,1781,0,2980],duty:0,test:0,ma:0,lock:0,arm:60,field:0,wifi:1,ppp:0,radio:3,lte:1,rssi:-55,csq:22,n60:49,ready60:+(i!==4),pt60:t+.9,ph60:h+2.2,wet60:i===2?[.93,.83,.62]:[.85,.44,.16],support60:25,scored60:19,et60:.6,eh60:2.1,cloud:1,heap:114680,ready:i!==4,n:109,pt:t+.3,ph:h+1.4,support:43,wet:i===2?[.98,.95,.78]:[.91,.31,.08],cases:66,correct:54,scored:50,et:.26,eh:1.2,bt:.31,bh:1.7}
 rows=Array.from({length:120},(_,j)=>[Date.now()-(119-j)*60000,t+Math.sin(j/9)*1.5,h+Math.sin(j/12)*4,j<110?1:level,0,j<110?0:S.alarm,0,-55+Math.round(6*Math.sin((119-j)*.25)+2*Math.sin(j*4)*(j!==119)),22+Math.round(4*Math.sin((119-j)*.13))])
 S.forecastAge=0;S.fc=demoForecast(t,h,i)
 rows.forEach(r=>{r[9]=demoForecast(r[1],r[2],i);r[10]=0})
 rows[119][9]=S.fc
 rows[119][1]=S.valid?t:null;rows[119][2]=S.valid?h:null
 document.querySelectorAll('#sim button').forEach((b,k)=>b.classList.toggle('sel',i===k));render();fill()
}
function start(){tab(0)
if(demo){$('logout').hidden=true;$('sim').hidden=false;scenario(0)}
else{$('login').showModal();$('login').oncancel=e=>e.preventDefault();setInterval(poll,2500)}

}

const spec5={extraSec:['Tiếp tục chạy sau khi LOW hạ (giây)',0,3],pl:['LOW khi xả (%)',50,100],pm:['MID (%)',50,100],ph:['HIGH (%)',50,100],start:['Bắt đầu (2 MID, 3 HIGH)',2,3],rest:['Nghỉ (s)',2,300],limit:['Chạy AUTO tối đa (s)',5,90]}
function read5(){
 spec5.limit[0]=S.fw>=10?"Cảnh báo chạy lâu (giây)":"Chạy AUTO tối đa (s)"; spec5.limit[2]=S.fw>=9?90:60; $('inputs5').innerHTML=Object.entries(spec5).map(([k,[title,min,max]])=>'<label>'+title+'<input type="number" required min="'+min+'" max="'+max+'" id="op'+k+'" value="'+Number(S[k==='ph'?'pHigh':k]??(k==='extraSec'?3:0))+'"></label>').join('')
 $('events5').innerHTML=['SHT30','Phao','HIGH','Bơm','Nhiệt độ','Độ ẩm'].map((t,i)=>'<label><input type="checkbox" style="width:auto" value="'+(1<<i)+'" '+(S.mask&(1<<i)?'checked':'')+'>'+t+'</label>').join(' ')
 loaded5=true
}
$('plan5').onsubmit=e=>{
 e.preventDefault()
 const d=Object.fromEntries(Object.keys(spec5).filter(k=>k!=='extraSec'||S.fw>=9).map(k=>[k,+$('op'+k).value]))
 if(d.pl>d.pm||d.pm>d.ph||d.limit>S.runSec)return toast('Cần LOW ≤ MID ≤ HIGH và thời gian trong giới hạn của bo')
 d.mask=Number(S.mask)
 cmd('policy',d)
}
$('manual5').onclick=()=>{
 const pwm=+$('power5').value,seconds=+$('sec5').value
 if(!Number.isInteger(seconds)||seconds<1||seconds>Math.min(S.limit,S.fw>=6?60:30))return toast('Kiểm tra thời gian chạy')
 if(confirm('Chạy bơm '+pwm+'% trong '+seconds+' giây?'+(S.auto?' Sau khi chạy xong, bo trở về AUTO.':'')))cmd('manual',{pwm,seconds})
}

async function operations5(){
 const names={smsTarget:'Cài đặt SMS',config:'Hiệu chỉnh',grant:'Cấp quyền',revoke:'Thu hồi',manual:'Chạy tay',auto:'AUTO',stop:'Dừng',reset:'Xóa khóa',policy:'Cấu hình',sound:'Còi',mute:'Tạm im'}
 try{
  const rows=await api('operations')
  $('records5').textContent=''
  if(!rows.length)$('records5').textContent='Chưa có lệnh'
  for(const r of rows){
   const item=document.createElement('p')
   item.className='operationRow'; item.textContent=fmt(r.ts)+'  ·  '+(names[r.cmd]||r.cmd)+'  ·  '+(r.result===1?'Bo chấp nhận':r.result===-1?'Bo từ chối':'Chưa có xác nhận')
   $('records5').append(item)
  }
 }catch{$('records5').textContent='Không tải được nhật ký'}
}
async function clearOperations(){if(!confirm('Xóa toàn bộ nhật ký lệnh trên AWS? Dữ liệu cảm biến vẫn được giữ.'))return;try{await api('operations/clear',{});toast('Đã xóa nhật ký lệnh');operations5()}catch{toast('Không xóa được nhật ký')}}
$('log5').ontoggle=()=>{if($('log5').open)operations5()}

function diagnosis5(s,h){
 if(!s.remote||s.age>40||!h.length)return ''
 const samples=h.slice(-3)
 if(samples.length<3||samples[2][0]-samples[0][0]>75000)return ''
 if(samples.every(r=>r[6]===0&&r[4]>=40))return 'Dòng đo vẫn cao ở ba mẫu PWM 0%. Kiểm tra cảm biến dòng và mạch công suất.'
 if(samples[2][0]-samples[0][0]>=35000&&samples.every(r=>r[6]>0&&r[3]>=1)&&samples[2][3]>=samples[0][3])return 'Chưa thấy mức nước giảm qua ba mẫu. Kiểm tra nước vào và ống xả.'
 return ''
}

let bootState={},lastPoll5=0
function arrangeCloud(){
 const sections=[...document.querySelectorAll('main section')]
 const card=(title,where)=>{
  const a=document.createElement('article')
  a.innerHTML='<h2>'+title+'</h2>'
  where.prepend(a);return a
 }
 const controls=sections[1].querySelector('.grid'),settings=sections[5].querySelector('.grid'),alerts=sections[6].querySelector('.grid')
 const pump=$('pump').closest('article')
 pump.insertAdjacentHTML('afterend',`<article id="signalCard"><h2>Tín hiệu mạng 4G</h2><p id="signalResult"></p><p class="sub">Khi kiểm tra, kết nối 4G sẽ gián đoạn tạm thời trong lúc đo và kết nối lại. Điều khiển qua mạng có thể bị chậm.</p><button id="signalCheck">Kiểm tra tín hiệu 4G</button></article>`)
 $('signalCheck').onclick=()=>cmd('signalCheck')
 const session=card('Vận hành',pump)
 session.querySelector('h2').textContent='Quyền điều khiển'
 session.id='sessionCard'
 session.append($('session5'),$('grant5').parentElement)
 session.insertAdjacentHTML('beforeend','<p id="explain5" class="sub"></p><button class="jump5" onclick="tab(5)">Cài đặt bơm →</button>')
 const plan=card('Bơm tự động',settings)
 plan.id='autoPlan'
 plan.append($('limits5'),$('plan5'))
 $('ops').querySelector('details').remove()
 plan.insertAdjacentHTML('beforeend','<button class="jump5" onclick="tab(1)">Điều khiển bơm →</button>')
 $('settings').before(Object.assign(document.createElement('p'),{className:'sub',textContent:'Các ngưỡng này hiện chỉ đọc trên AWS vì firmware v5 chưa nhận lệnh hiệu chỉnh từ xa. TP604 lúc nghỉ là điện áp mạch đo dòng khi bơm tắt, dùng để trừ độ lệch trước khi tính dòng. Chỉ thay khi đã đo bằng VOM với bơm dừng.'}))
 const sound=card('Âm thanh còi',settings)
 settings.append($('alerts').closest('article'))
 $('alarmHistory').append($('events'))
 sound.append($('audio5'))
 document.querySelector('[data-c=mute]').parentElement.hidden=true
 $('audio5').innerHTML=`<p id="sound5"></p><div class="soundSwitch" role="group" aria-label="Chế độ còi">
 <button data-sound="on" onclick="soundMode('on')">Bật</button>
 <button data-sound="off" onclick="soundMode('off')">Tắt</button>
 </div><p id="scheduleStatus" class="sub"></p>`
 sound.classList.add('soundCard')
 sound.querySelector('h2').append($('audio5').querySelector('.soundSwitch'))
 const events=$('events5');events.previousElementSibling.remove()
 sound.insertAdjacentHTML('beforeend','<h3>Còi báo theo sự kiện</h3>')
 sound.append(events)
 sound.insertAdjacentHTML('beforeend','<button id="saveEvents" class="primary" type="button">Lưu</button>')
 $('saveEvents').onclick=async()=>{
  const d=Object.fromEntries(Object.keys(spec5).filter(k=>k!=='extraSec'||S.fw>=9).map(k=>[k,Number(S[k==='ph'?'pHigh':k]??(k==='extraSec'?3:0))]))
  d.mask=[...events.querySelectorAll('input:checked')].reduce((m,b)=>m|+b.value,0)
  const mode=soundDraft
  const changed=d.mask!==S.mask
  if(changed){
   if($('save5').disabled)return toast('Dừng AUTO để lưu thay đổi sự kiện còi')
   const result=await api('cmd',{cmd:'policy',...d}).catch(()=>null)
   if(!result?.id)return toast('Chưa lưu được sự kiện còi')
   toast('Đang chờ bo xác nhận cấu hình còi')
   const until=Date.now()+45000
   while(Date.now()<until){
    await new Promise(resolve=>setTimeout(resolve,1500))
    const state=await api('state').catch(()=>null)
    if(state&&Math.abs(state.receipt)===result.id){
     if(state.receipt<0)return toast('Bo từ chối cấu hình còi')
     if(mode!==null&&Number(mode==='on')!==state.buzzer)await cmd('sound',{on:Number(mode==='on')})
     else{soundDraft=null;toast('Đã lưu cấu hình còi')}
     return
    }
   }
   return toast('Chưa có xác nhận cấu hình còi')
  }
  if(mode!==null)await cmd('sound',{on:Number(mode==='on')})
 }
 $('radio').closest('article').prepend($('lteBtn'))
 $('events').parentElement.style.gridColumn='1 / -1'
 $('health').parentElement.hidden=true
 $('radio').closest('article').hidden=true
 pump.querySelector('.note').remove()
 $('pump').after(document.querySelector('[data-c=stop]').parentElement)
 pump.append($('log5'))
 $('ops').insertAdjacentHTML('beforeend','<p id="why5" class="sub"></p>')
 $('remoteNote').outerHTML='<div id="remoteNote" role="status"><span id="mode5"></span><span id="bootInfo"></span><button onclick="tab(1)" id="openControls">Điều khiển →</button></div>'
 $('remoteNote').after($('confirmation5'))
 $('grant5').className='primary'
 $('events5').className='inputs'
 const water=document.createElement('div'),floats=$('floats').closest('article')
 water.className='waterStack'
 floats.before(water);water.append(floats,$('tideCard'),$('hydroCard'))
 $('metrics').after($('future').closest('.grid'))
 setInterval(updateBoot,500)
}
function refreshLayout(s){
 if(!$('mode5'))arrangeCloud()
 lastPoll5=Date.now()
 if(bootState.boot!==s.boot)bootState={boot:s.boot}
 if(s.arm>0)bootState.seen=true
 if(s.permit)bootState.seen=false
 $('link').textContent=(s.ppp&&!s.wifi?'4G':s.wifi?'Wi-Fi':'AWS')+' · v'+s.fw+' · '+s.age+' s'
 updateBoot()
}
function durationText(seconds){
 seconds=Math.max(0,Math.floor(seconds));const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60),remaining=seconds%60
 return (hours?hours+' giờ ':'')+(minutes||hours?minutes+' phút ':'')+remaining+' giây'
}
function updateBoot(){
 if(!S||!$('mode5')||!S.remote)return
 const s=S,age=s.age+Math.floor((Date.now()-lastPoll5)/1000)
 const left=Math.max(0,(s.arm||0)-age),stale=isOffline()
 const busy=s.auto||s.duty
 const issue=stale?'Chờ dữ liệu mới':s.readOnly?'Chỉ xem':s.downloading||s.otaStatus?'Đang cập nhật hoặc cần kiểm tra OTA':s.lock?'Bơm đang khóa':!s.valid||s.level<0||s.ma<0?'Kiểm tra cảm biến':!busy&&s.ma>=40?'Kiểm tra dòng khi bơm dừng':''
 const status=issue|| (s.permit?'Đã cấp quyền từ xa':busy?'Chưa cấp quyền nhiều lệnh':left?'Đã nhận BOOT · còn khoảng '+left+' giây':bootState.seen?'Xác nhận BOOT đã hết hạn':'Chưa cấp quyền từ xa')
 $('mode5').textContent=stale?'Mất cập nhật':(s.manual?'Chạy tay':s.auto?'Tự động':'Bơm tắt')+' · '+s.duty+'%'
 $('bootInfo').textContent=status
 $('openControls').hidden=active===1||s.readOnly
 $('session5').textContent=status
 $('remoteNote').classList.toggle('confirmed',!!(left||s.permit)&&!issue)
 $('explain5').textContent=s.readOnly?'Khóa này chỉ cho phép xem dữ liệu.':stale?'Kiểm tra kết nối trước khi gửi lệnh.':s.lock?'Xử lý nguyên nhân trước khi xóa khóa. '+(left?'Đã nhận BOOT, còn khoảng '+left+' giây.':'Giữ BOOT 2–3 giây để xác nhận xóa khóa.'):s.permit?'Bạn có thể dùng nhiều lệnh. Quyền hết khi thu hồi, có khóa lỗi hoặc bo khởi động lại.':busy?'Dừng bơm trước khi cấp quyền nhiều lệnh.':left?'Chọn Cho phép từ xa để dùng nhiều lệnh, hoặc bật AUTO một lần. BOOT riêng lẻ chưa bật bơm.':'Sau khi bo khởi động, giữ BOOT 2–3 giây rồi thả. Chờ khoảng 20 giây để AWS nhận tín hiệu. Trong 60 giây kể từ lúc nhấn, chọn Cho phép từ xa. BOOT không tự bật AUTO.'
 $('why5').textContent=issue||(busy?'Dừng bơm trước khi chạy tay.':!s.permit?'Chạy tay cần quyền từ xa.':s.level<1?'Chạy tay cần nước vượt LOW.':'')
 $('grant5').disabled=!!(issue||busy||!left||s.permit)
 $('manual5').disabled=!!(issue||busy||!s.permit||s.level<1)
 $('save5').disabled=!!(issue||busy||!(left||s.permit))
 document.querySelector('[data-c=auto]').disabled=!!(issue||busy||!s.runSec||!(left||s.permit))
 document.querySelector('[data-c=reset]').disabled=!!(!s.lock||!left||stale||s.duty||s.level<0||s.ma<0||s.ma>=40||s.readOnly)
 if(s.fw>=7){
  const stop=document.querySelector('[data-c=stop]'),auto=document.querySelector('[data-c=auto]'),reset=document.querySelector('[data-c=reset]')
  if(!$('hand7')){
   $('sessionCard').querySelector('h2').hidden=true
   $('grant5').parentElement.hidden=true
   stop.textContent='OFF · Dừng'
   auto.textContent='AUTO · Tự động'
   auto.insertAdjacentHTML('afterend','<button id="hand7" aria-controls="ops">Thủ công</button>')
   $('hand7').onclick=()=>{const b=$('hand7');b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')!=='true'));updateBoot()}
  }
  $('signalResult').textContent=s.signalPending?'Đang kiểm tra…':s.csqLast>=0?'CSQ '+s.csqLast+'/31 · đo cách đây '+durationText(s.csqAge+age):'Chưa có số đo hợp lệ'
 $('signalCheck').disabled=s.fw<8||s.readOnly||!s.lte||stale||s.signalPending
 const state=s.restoring?'Đang kiểm tra trước khi khôi phục AUTO':s.manual?'Thủ công · sau đó '+(s.resume?'AUTO':'OFF'):s.auto?(s.duty?'AUTO · đang bơm':'AUTO · chờ'):'OFF'
  $('mode5').textContent=stale?'Mất cập nhật':'Trạng thái máy bơm hiện tại: '+(s.manual?'Thủ công':s.auto?'AUTO':'OFF')
  $('bootInfo').textContent=issue||(!s.permit?'Cần kích hoạt lần đầu':'')
  $('session5').textContent=stale?'Chờ dữ liệu mới':state
  $('explain5').textContent=s.readOnly?'Chỉ xem':s.lock?(left?'Đã nhận BOOT. Xóa khóa sau khi xử lý lỗi.':'Xử lý lỗi rồi giữ BOOT 2–3 giây để xóa khóa.') : !s.permit?'Giữ BOOT trên bo 2–3 giây một lần để kích hoạt điều khiển. Bơm vẫn ở OFF.':'AUTO hoạt động cả khi mất mạng và có thể khôi phục sau mất điện nếu bo kiểm tra đạt. OFF hủy cả chạy tay và AUTO.'
  reset.hidden=!s.lock||!!s.readOnly
  auto.disabled=!!(issue||busy||s.manual||!s.permit||!s.runSec)
  $('ops').hidden=!!s.readOnly||!s.manual&&$('hand7').getAttribute('aria-expanded')!=='true'
  $('why5').textContent=issue||(!s.permit?'Cần kích hoạt lần đầu':s.manual?'Đang chạy tay':s.duty?'Chọn OFF trước khi chuyển sang chạy tay':s.level<1?'Mực nước cần đạt LOW':s.auto?'Kết thúc bình thường sẽ trở về AUTO':'')
  $('manual5').disabled=!!(issue||s.manual||s.duty||s.restoring||!s.permit||s.level<1||s.ma>=40)
  $('hand7').hidden=!!s.readOnly
  for(const [b,on] of [[auto,s.auto],[stop,!s.auto&&!s.manual],[ $('hand7'),s.manual]]) {
   b.classList.toggle('primary',b===auto||b.id==='hand7'&&!!on)
   b.setAttribute('aria-pressed',String(!!on))
  }
 }

}

function soundMode(mode){
 if(isOffline())return
 soundDraft=mode;render();updateOffline()
}

function settings6(s){
 if(!$('sms6')){
  const form=$('settings')
  form.insertAdjacentHTML('afterbegin',`<div class="storagePreset"><label>Điều kiện bảo quản (GSP)<select id="storagePreset"><option value="">Tùy chỉnh</option><option value="15,30,75">Điều kiện thường · 15–30 °C, ≤75% RH</option><option value="2,30">Không quá 30 °C</option><option value="2,25">Không quá 25 °C</option><option value="2,15">Không quá 15 °C</option><option value="2,8">Bảo quản lạnh · 2–8 °C</option><option value="8,15">Bảo quản mát · 8–15 °C</option><option value="8,25">Không dưới 8 °C</option></select></label><p class="sub">Chọn theo nhãn thuốc. Các mức đặc biệt chỉ điền nhiệt độ; độ ẩm theo yêu cầu riêng. <a href="https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/12-vbhn-byt.pdf" target="_blank" rel="noopener">12/VBHN-BYT, Phụ lục I, mục 6.14</a>.</p></div>`)
  $('storagePreset').onchange=()=>{const v=$('storagePreset').value;if(!v)return;const [low,high,rh]=v.split(',').map(Number);$('low').value=low;$('high').value=high;if(rh!==undefined){$('rhLow').value=0;$('rhHigh').value=rh}editing6=true}
  form.previousElementSibling.hidden=true
  form.oninput=()=>editing6=true
  const ranges={zeroMV:[0,40],minMA:[1,39],maxMA:[2,325],runSec:[5,120],delaySec:[1,3600],low:[-30,70],high:[-29,85],rhLow:[0,99],rhHigh:[1,100],offsetT:[-5,5],offsetH:[-15,15]}
  for(const [k,[lo,hi]] of Object.entries(ranges))Object.assign($(k),{min:lo,max:hi})
  $('maxMA').parentElement.firstChild.textContent='Dòng tối đa (≤325 mA)'
  form.insertAdjacentHTML('beforeend','<p id="info6" class="sub"></p><div class="buttons6"><button id="apply6" class="primary">Lưu</button></div>')
  $('manual5').after(Object.assign(document.createElement('p'),{className:'sub',textContent:'Dưới 50% chưa kiểm chứng lưu lượng. Bơm có thể không khởi động hoặc bị ngắt do dòng thấp.'}))
  $('autoPlan').after(Object.assign(document.createElement('article'),{id:'channels6'}))
  $('channels6').innerHTML=`<h2>Người nhận cảnh báo</h2><form id="sms6"><label>Số di động nhận SMS<input id="dest6" type="tel" placeholder="0xxxxxxxxx hoặc +84…"></label><p id="smsInfo6" class="sub"></p><p>Gửi khi nước tới HIGH hoặc bơm bị khóa. Có thể phát sinh cước.</p><div class="buttons6"><button class="primary">Lưu</button><button type="button" onclick="cmd('smsTarget',{number:0})">Tắt SMS</button></div></form><hr><form id="mail6"><label>Email nhận cảnh báo<input type="email" id="recipient6" placeholder="Để trống nếu không nhận email"></label><h3>Cấu hình gửi Gmail</h3><label>Địa chỉ Gmail gửi thư<input type="email" id="sender6" autocomplete="username"></label><label>Mật khẩu ứng dụng Gmail<input type="password" id="password6" autocomplete="new-password" placeholder="16 ký tự"></label><p class="sub">Tạo mật khẩu ứng dụng trong tài khoản Google đã bật xác minh hai bước. <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">Tạo mật khẩu ứng dụng</a>. Để trống mật khẩu nếu giữ tài khoản gửi hiện tại.</p><p id="mailInfo6" class="sub"></p><div class="buttons6"><button class="primary">Lưu</button><button type="button" id="mailTest6">Gửi email thử</button></div></form>`
  $('sms6').onsubmit=e=>{
   e.preventDefault()
   const n=$('dest6').value.replace(/[ .-]/g,'').replace(/^\+84/,'0')
   if(!/^0[35789][0-9]{8}$/.test(n))return toast('Nhập số di động Việt Nam hợp lệ')
   if(confirm('Bật SMS gửi tới '+n+'?'))cmd('smsTarget',{number:Number(n)})
  }
  api('email').then(m=>{
   $('recipient6').value=m.recipient;$('sender6').value=m.sender||''
   $('mailInfo6').textContent=m.mailReady?m.status||'Đã kết nối tài khoản gửi':'Chưa cấu hình Gmail gửi thư.'
  }).catch(()=>toast('Không đọc được cấu hình thư'))
  $('mailTest6').onclick=async()=>{
   const button=$('mailTest6')
   button.disabled=true
   $('mailInfo6').textContent='Đang gửi email thử đến địa chỉ đã lưu…'
   try{await api('email/test',{});$('mailInfo6').textContent='Đã gửi email thử. Hãy kiểm tra hộp thư đến và thư rác.'}
   catch{$('mailInfo6').textContent='Chưa gửi được email thử. Kiểm tra cấu hình đã lưu và kết nối mạng.'}
   finally{button.disabled=false}
  }
  $('mail6').onsubmit=async e=>{
   e.preventDefault()
   try{const result=await api('email',{recipient:$('recipient6').value.trim(),sender:$('sender6').value.trim(),password:$('password6').value});$('password6').value='';$('mailInfo6').textContent=result.mailReady?'Đã xác thực Gmail gửi thư':'Đã lưu địa chỉ nhận. Chưa cấu hình Gmail gửi.';toast('Đã lưu cấu hình email')}catch{toast('Chưa lưu được email')}
  }
 }
 for(const k in fields)$(k).disabled=false
 $('apply6').disabled=$('save5').disabled
 if($('saveEvents'))$('saveEvents').disabled=isOffline()||!!s.readOnly
 $('info6').textContent=$('apply6').disabled?'Để lưu, dừng AUTO và cấp quyền tại Điều khiển.':'Chọn điều kiện bảo quản và nhấn Lưu để áp dụng.'
 $('smsInfo6').textContent=(s.smsEnabled?'Đang bật · số đuôi '+String(s.smsTail).padStart(4,'0'):'SMS đang tắt')+(s.sms!==0?' · ':'')+(s.sms===1?'Bo đã gửi SMS gần nhất':s.sms===-1?'Lần gửi SMS gần nhất bị lỗi':'')
}

function connectionAge(){
 if(S&&lastStateAt)return Math.max(0,Math.floor(S.age+(Date.now()-lastStateAt)/1000))
 return pollFailedAt?Math.floor((Date.now()-pollFailedAt)/1000):0
}
function isOffline(){
 return !demo&&connectionAge()>=30
}
function updateOffline(){
 const offline=isOffline()
 document.body.classList.toggle('offline',offline)
 const blocked=offline&&[1,2,5].includes(active)
 document.body.classList.toggle('offlinePageActive',blocked)
 $('offlinePage').hidden=!blocked
 const age=connectionAge()
 const duration=(age>=3600?Math.floor(age/3600)+' giờ ':'')+(age>=60?Math.floor(age%3600/60)+' phút ':'')+age%60+' giây'
 $('connection').hidden=!offline
 if(offline){
  $('offlinePage').querySelector('.offlineDuration').textContent='Đã mất kết nối '+duration
  $('connection').textContent='Mất kết nối · '+duration
  $('link').textContent='Mất kết nối'
  $('remoteNote').hidden=true
  $('banner').hidden=true
 }else if(S&&$('mode5')){
  $('remoteNote').hidden=false
  if($('stats').querySelector('.offlinePanel'))stats()
 }
 if(offline&&$('stats')&&!$('stats').querySelector('.offlinePanel'))$('stats').innerHTML='<div class="offlinePanel compact"><img src="'+$('offlinePage').querySelector('img').src+'"><h3>Mất kết nối</h3><p>Vui lòng kết nối lại thiết bị bằng 4G hoặc Wi-Fi.</p></div>'
 for(const id of ['metrics']){
  const el=$(id);if(el)el.classList.toggle('cachedState',offline)
 }
}

setInterval(updateOffline,1000)
