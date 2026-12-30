const names=['Thời gian','Nhiệt độ °C','Độ ẩm %RH','Mức nước','Dòng mA','Mã lỗi','PWM %','Wi-Fi (dBm)','4G (CSQ)',null,null,'Mực nước trạm (m)','Thủy triều dự báo (m)']
const colors=['','#e47327','#1679dc','#069778','#7e46ce','#da4242','#0097bb','#1267c4','#8756ca','','','#196b97','#bf7c16']
const minutes=[1,3,5,10,15,30,60,120,300,600,720,1440],sizes=[320,420,550,700,900]
const byId=(k,v)=>$(k).value=v
const escapeText=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const basePlot=()=>({plotName:'Nhiệt độ và độ ẩm',nameColor:'#1d1d1f',forecastHorizon:'10',type:'line',width:'4',height:'320',gx:true,gy:true,xl:'Thời gian',yl:'',xmin:'',xmax:'',ymin:'',ymax:'',lines:[1,2],colors:[...colors]})
let pref={plots:[basePlot()],range:11,average:true,fold:false,view:0,forecast:false},editing=-1,page=0,reportRows=[],reportKeys=[],archive=[],lastArchive=0
try{Object.assign(pref,JSON.parse(localStorage.getItem('r12-layout-v1')||'{}'))}catch{}
for(const plot of pref.plots)plot.colors=colors.map((color,k)=>plot.colors[k]||color)
function storeLayout(){try{localStorage.setItem('r12-layout-v1',JSON.stringify(pref))}catch{}}
function collapse(){if(innerWidth<=900)document.body.classList.toggle('open');else{pref.fold=document.body.classList.toggle('fold');storeLayout()}updateFold();setTimeout(redraw,280)}
function updateFold(){let closed=innerWidth<=900?!document.body.classList.contains("open"):document.body.classList.contains("fold");$("foldButton").setAttribute("aria-label",closed?"Mở rộng":"Thu gọn");$("foldButton").classList.toggle("closed",closed)}
document.body.classList.toggle('fold',!!pref.fold);updateFold()
function dashboard(){
 forecastPanel()
 $('badge').hidden=!S.alarm;$('badge').textContent=alarms(S.alarm).split(' · ').length
 $('realBenchWarning').hidden=!S.realBench
 $('benchTitle').textContent=S.realBench?'Thử bơm thật · có giám sát':'Thử J601 với điện trở'
 $('benchWarning').textContent=S.realBench?'Đã kiểm điện áp và dòng, mắc bảo vệ phù hợp. Đặt giới hạn dòng và thời gian trong Cài đặt sau mỗi lần khởi động. Lệnh thử bỏ qua phao và SHT30.':'Tháo bơm thật. Tắt nguồn, gắn 24 Ω ≥2 W vào J601, đóng JP601. Chế độ này bỏ qua phao để thử tải giả.'
 $('benchDetails').textContent=S.realBench?'Dòng hiển thị đã lọc, không đại diện dòng đỉnh. Quan sát scope và nguồn giới hạn dòng. Giữ BOOT để cho phép từng lần thử.':'Ước tính 99 mA ở 50%, 198 mA ở 100%. Đọc TP604 sau khoảng 0,5 giây.'
 if(S.remote&&Date.now()-lastArchive>120000){lastArchive=Date.now();api('export').then(x=>{archive=x;redraw()}).catch(()=>toast('Không tải được lịch sử dài'))}
 redraw();stats();if(active===3)table(page)
}
function stats(){
 if(pref.view!==$('view').selectedIndex){pref.view=$('view').selectedIndex;storeLayout()}
 $('stats').innerHTML=line('Cập nhật lúc',fmt(rows.at(-1)[0]))+(pref.view?line('Đường truyền',S.age>40?'Dữ liệu cũ':S.wifi?'Wi-Fi':S.ppp?'4G':'Tại chỗ')+line('Wi-Fi',S.wifi&&S.rssi<0?S.rssi+' dBm':'Chưa có số đo')+line('Mạng di động',['Tắt','Đợi AT','Đợi mạng','Đã đăng ký','Mở PPP','4G có IP'][S.radio]||'Chưa kết nối')+line('CSQ',S.csq>=0?S.csq+'/31':'Chưa có số đo')+line('SMS',!S.smsEnabled?'Tắt':S.sms>0?'Modem đã nhận':S.sms<0?'Lỗi / chờ':'Sẵn sàng')+line('Đồng bộ',S.cloud===1?'Đã gửi':S.cloud<0?'Chờ hoặc lỗi':'Chưa gửi')+line('Hoạt động',Math.floor(S.up/60)+' phút')+line('Firmware','v'+S.fw)+line('Bộ nhớ trống',Math.round(S.heap/1024)+' KiB'):$('floats').innerHTML+line('SHT30',S.valid?num(S.t)+' °C · '+num(S.h)+' %RH':'Mất dữ liệu')+line('INA180A1',S.ma<0?'Lỗi ADC':S.ma+' mA'))
}
$('view').selectedIndex=pref.view
$('height').innerHTML=sizes.map(v=>'<option>'+v+'</option>').join('')
const props=['plotName','nameColor','type','xl','yl','xmin','xmax','ymin','ymax','height','width','forecastHorizon']
const seriesKeys=[1,2,3,4,6,7,8,11,12]
const titleNames={1:'Nhiệt độ',2:'độ ẩm',3:'mức nước',4:'dòng mA',6:'PWM',7:'Wi-Fi',8:'4G',11:'mực nước trạm',12:'thủy triều Sài Gòn'}
let titleBase='',titleBaseLines=[],titleAutomatic=true
function seriesTitle(keys){
 let words=keys.map(k=>titleNames[k])
 if(!words.length)return ''
 words[0]=words[0][0].toUpperCase()+words[0].slice(1)
 return words.length<2?words.join(''):words.slice(0,-1).join(', ')+' và '+words.at(-1)
}
function updateTitle(){
 const selected=seriesKeys.filter(k=>$('line'+k).checked)
 let extra=selected.filter(k=>!titleBaseLines.includes(k)).map(k=>titleNames[k])
 $('plotName').value=titleAutomatic?seriesTitle(selected):[titleBase,...extra].filter(Boolean).join(', ')
}
$('plotName').addEventListener('input',()=>{
 titleAutomatic=false;titleBase=$('plotName').value;titleBaseLines=seriesKeys.filter(k=>$('line'+k).checked)
})
function editPlot(i){
 if(i<0&&pref.plots.length>=8)return toast('Tối đa 8 biểu đồ')
 editing=i;let c=pref.plots[i]||basePlot()
 for(const id of ['width','height']){
  const select=$(id)
  select.querySelector('[data-custom]')?.remove()
  if(!Array.from(select.options).some(o=>o.value===c[id])){
   const option=new Option(c[id].replace('px','')+' px',c[id])
   option.dataset.custom='';select.add(option)
  }
 }
 for(let k of props)byId(k,k==='forecastHorizon'?(c[k]||'10'):c[k]);$('gx').checked=c.gx;$('gy').checked=c.gy
 $('series').innerHTML=seriesKeys.map(k=>'<label><input type="checkbox" id="line'+k+'" '+(c.lines.includes(k)?'checked':'')+'><span style="color:'+escapeText(c.colors[k])+'">'+names[k]+'</span><input type="color" aria-label="Màu '+names[k]+'" id="color'+k+'" value="'+escapeText(c.colors[k])+'"></label>').join('')
 titleAutomatic=c.titleAutomatic??(c.plotName===seriesTitle(c.lines))
 titleBase=c.titleBase??c.plotName;titleBaseLines=c.titleBaseLines??[...c.lines]
 for(const k of seriesKeys){
  $('line'+k).onchange=updateTitle
  $('color'+k).oninput=()=>$('color'+k).previousElementSibling.style.color=$('color'+k).value
 }
 $('plotName').style.color=$('nameColor').value
 $('editor').showModal()
}
$('nameColor').oninput=()=>$('plotName').style.color=$('nameColor').value
$('plotForm').onsubmit=e=>{
 e.preventDefault();let c=basePlot();c.titleAutomatic=titleAutomatic;c.titleBase=titleBase;c.titleBaseLines=titleBaseLines;for(let k of props)c[k]=$(k).value
 c.gx=$('gx').checked;c.gy=$('gy').checked;c.lines=seriesKeys.filter(k=>$('line'+k).checked)
 for(let k of seriesKeys)c.colors[k]=$('color'+k).value
 if(!c.lines.length||!c.plotName.trim()||c.ymin&&c.ymax&&+c.ymin>=+c.ymax||c.xmin&&c.xmax&&c.xmin>=c.xmax)return alert('Chọn ít nhất một đại lượng, đặt tên và kiểm tra giới hạn trục.')
 pref.plots[editing<0?pref.plots.length:editing]=c;$('editor').close();layout()
}
function movePlot(from,to){if(from>=0&&to>=0&&to<pref.plots.length){pref.plots.splice(to,0,...pref.plots.splice(from,1));layout()}}
function removePlot(i){if(confirm('Xóa biểu đồ này khỏi giao diện?')){pref.plots.splice(i,1);layout()}}
function layout(){
 storeLayout()
 $('plots').innerHTML=pref.plots.map((p,i)=>'<article class="plot" id="plot'+i+'"><div class="row drag" title="Kéo để đổi vị trí"><b class="grip">⠿</b><h2 style="color:'+escapeText(p.nameColor)+'">'+escapeText(p.plotName)+'</h2><i></i>'+'<button title="Tùy chỉnh biểu đồ" aria-label="Tùy chỉnh biểu đồ" onclick="editPlot('+i+')">✎</button><button title="Xóa biểu đồ" onclick="removePlot('+i+')">×</button></div><div class="sub">'+p.lines.map(k=>'<span style="color:'+escapeText(p.colors[k])+'">● '+names[k]+'</span>').join('　')+'</div><svg></svg><footer></footer><div class="edge" title="Kéo đổi chiều rộng"></div><div class="corner" title="Kéo đổi cả hai chiều"></div><div class="handle" title="Kéo đổi chiều cao"></div></article>').join('')
 pref.plots.forEach((p,i)=>bindPlot($('plot'+i),i,p))
 redraw()
}
function toggleForecast(){pref.forecast=!pref.forecast;setPlotMode()}
function setPlotMode(mode){
 if(mode!==undefined)pref.average=mode
 pref.range=+$('range').value
 let m=minutes[pref.range];$('rangeName').textContent=m<60?m+' phút':m/60+' giờ'
 $('average').classList.toggle('sel',pref.average);$('latest').classList.toggle('sel',!pref.average)
 $('forecast').classList.toggle('sel',!!pref.forecast);$('forecast').setAttribute('aria-pressed',!!pref.forecast)
 storeLayout();redraw()
}
function combined(){return archive.length&&rows.length?archive.filter(r=>r[0]<rows[0][0]).concat(rows):rows}
function redraw(){
 if(!rows.length||active!==0)return
 let all=combined(),end=all.at(-1)[0],start=end-minutes[pref.range]*60000
 const cols=Math.max(1,Math.floor(($('plots').clientWidth+14)/329))
 const unit=($('plots').clientWidth+14)/cols
 $('period').textContent=all.filter(a=>a[0]>=start).length+' mẫu · từ '+clock(Math.max(start,all[0][0]))
 pref.plots.forEach((c,i)=>{
  const horizon=[5,10,20,30,60].includes(Number(c.forecastHorizon))?Number(c.forecastHorizon):10
 const historic=new Map()
 if(pref.forecast)for(const r of all){
  if(!Array.isArray(r[9])||!Number.isFinite(r[10])||r[10]<0||r[10]>90)continue
  const f=forecastData({fc:r[9]},horizon)
  if(!f?.ready||!Number.isFinite(f.pt)||!Number.isFinite(f.ph))continue
  const issued=r[0]-r[10]*1000,target=issued+horizon*60000
  if(target>end)continue
  historic.set(Math.round(issued/60000),{time:target,issued,pt:f.pt,ph:f.ph})
 }
 const historyForecast=[...historic.values()].sort((a,b)=>a.time-b.time)
 function forecastAt(t){
  let lo=0,hi=historyForecast.length
  while(lo<hi){let m=(lo+hi)>>1;if(historyForecast[m].time<t)lo=m+1;else hi=m}
  let options=[historyForecast[lo-1],historyForecast[lo]].filter(Boolean).sort((a,b)=>Math.abs(a.time-t)-Math.abs(b.time-t))
  return options.length&&Math.abs(options[0].time-t)<=35000?options[0]:null
 }
  let el=$('plot'+i);if(!el)return
  el.style.width=cols===1||c.width==='4'?'100%':c.width.startsWith('px')?c.width.slice(2)+'px':(unit*Math.min(cols,+c.width)-14)+'px';el.style.height=c.height+'px'
  let svg=el.querySelector('svg'),foot=el.querySelector('footer'),w=Math.max(210,svg.clientWidth),h=svg.clientHeight||160
  let a=c.xmin?Date.parse(c.xmin):start,b=c.xmax?Date.parse(c.xmax):end
  let data=all.filter(r=>r[0]>=a&&r[0]<=b)
  if(c.lines.includes(11))data=data.concat(hydroChartRows().filter(r=>r[0]>=a&&r[0]<=b)).sort((x,y)=>x[0]-y[0])
  if(c.lines.includes(12)){
   if(!c.xmax)b=Math.max(b,Date.now()+3600000)
   data=data.concat(tideChartRows().filter(r=>r[0]>=a&&r[0]<=b)).sort((x,y)=>x[0]-y[0])
  }
  svg.onpointermove=null
  if(!data.length){svg.innerHTML='';foot.textContent='Không có mẫu trong khoảng này';return}
  a=c.xmin?a:Math.max(start,data[0][0]);b=c.xmax?b:Math.max(a+1,end,c.lines.includes(12)?Date.now()+3600000:end)
  let last=all.at(-1), futureTime=end-(Number.isFinite(S.forecastAge)?S.forecastAge*1000:0)+horizon*60000
  const f=forecastData(S,horizon)
  let canForecast=pref.forecast&&S&&S.valid&&f?.ready&&!(S.age>40)&&!(S.forecastAge>90)&&!c.xmax
  let forecasts=canForecast?c.lines.filter(k=>(k===1||k===2)&&Number.isFinite(last[k])&&Number.isFinite(k===1?f.pt:f.ph)):[]
  if(pref.forecast&&!c.xmax&&forecasts.length)b=Math.max(b,futureTime)
  let bins=new Map(),maxPts=Math.max(8,Math.floor((w-56)/(c.type==='bar'?12:5)))
  for(let r of data){let k=Math.min(maxPts-1,Math.floor((r[0]-a)/(b-a)*maxPts));if(!bins.has(k))bins.set(k,[]);bins.get(k).push(r)}
  let points=[...bins.values()].map(arr=>{
   let last=[...arr.at(-1)]
   for(let k of c.lines){
    const recent=arr.findLast(x=>Number.isFinite(x[k]))
    last[k]=recent?recent[k]:null
   }
   if(pref.average)for(let k of c.lines){let good=arr.filter(x=>x[k]!=null&&!((k===3||k===4)&&x[k]<0));last[k]=good.length?good.reduce((v,x)=>v+x[k],0)/good.length:null}
   return last
  })
  let vals=points.flatMap(r=>c.lines.map(k=>r[k])).filter(Number.isFinite).concat(forecasts.map(k=>k===1?f.pt:f.ph),historyForecast.filter(q=>q.time>=a&&q.time<=b).flatMap(q=>c.lines.filter(k=>k===1||k===2).map(k=>k===1?q.pt:q.ph))),low=c.ymin!==''?+c.ymin:Math.floor(Math.min(...vals,0)),high=c.ymax!==''?+c.ymax:Math.ceil(Math.max(...vals,1)*1.12)
  if(high<=low){if(c.ymin==='')low=high-1;else high=low+1}
  if(!vals.length){
   svg.innerHTML=''
   foot.textContent=c.lines.includes(8)?'Chưa có CSQ mới. Khi 4G dùng PPP, modem tạm dừng đo sóng.':c.lines.includes(7)?'Chưa có RSSI. Bo cần kết nối Wi-Fi ngoài.':'Chưa có dữ liệu hợp lệ'
   return
  }
  let X=t=>48+(w-68)*(t-a)/(b-a),Y=v=>h-28-(h-46)*(v-low)/(high-low)
  let g='',text=(x,y,t)=>'<text x="'+x+'" y="'+y+'" font-size="11" fill="#64748b">'+escapeText(t)+'</text>'
  for(let j=0;j<=4;j++){
   let v=low+(high-low)*j/4,x=X(a+(b-a)*j/4),y=Y(v)
   if(c.gx)g+='<path stroke="#e6edf5" d="M42 '+y+'H'+(w-12)+'"/>'
   if(c.gy)g+='<path stroke="#e6edf5" d="M'+x+' 16V'+(h-28)+'"/>'
   g+=text(0,y+4,num(v,high-low>9?1:2))
  }
  g+=text(0,11,c.yl)+text(42,h-6,clock(a))+text(w-52,h-6,clock(b))+text(w/2-20,h-6,w>320?c.xl:'')
  c.lines.forEach((k,j)=>{
   let d='',last=0,color=escapeText(c.colors[k]),bw=Math.min(50,(w-68)/Math.max(1,points.length)*.72/c.lines.length)
   for(let r of points){
    let v=r[k];if(v==null||(k===3||k===4)&&v<0||v<low||v>high){last=0;continue}
    let x=X(r[0]),y=Y(v),zero=Y(Math.max(low,Math.min(high,0)))
    if((k===11||k===12)&&c.type==='line')g+='<circle fill="'+color+'" r="3.5" cx="'+x+'" cy="'+y+'"/>'
    if(c.type==='bar')g+='<rect fill="'+color+'" x="'+(x+j*bw-bw*c.lines.length/2)+'" y="'+Math.min(y,zero)+'" width="'+Math.max(1,bw-.6)+'" height="'+Math.abs(zero-y)+'"/>'
    else{
     d+=(!last||r[0]-last>(k===12?3700000:Math.max(90000,(b-a)/maxPts*2))?'M':'L')+x+' '+y
    }
    last=r[0]
   }
   g+='<path stroke="'+color+'" stroke-width="2.4" fill="none" d="'+d+'"/>'
  })
  if(pref.forecast)for(const k of c.lines.filter(k=>k===1||k===2)){
   let d='',previous=0
   for(const q of historyForecast){
    if(q.time<a||q.time>end||q.time>b)continue
    const v=k===1?q.pt:q.ph
    if(v<low||v>high){previous=0;continue}
    d+=(previous&&q.time-previous<=90000?'L':'M')+X(q.time)+' '+Y(v)
    previous=q.time
   }
   if(d)g+='<path class="forecast-history" stroke="#858d98" stroke-width="2" fill="none" d="'+d+'"/>'
  }
  forecasts.forEach(k=>{
   let value=k===1?f.pt:f.ph
   if(value>=low&&value<=high&&last[k]>=low&&last[k]<=high)g+='<path class="forecast-line" stroke="#858d98" stroke-width="2.5" stroke-dasharray="6 5" fill="none" d="M'+X(last[0])+' '+Y(last[k])+' L'+X(futureTime)+' '+Y(value)+'"/><circle fill="#858d98" cx="'+X(futureTime)+'" cy="'+Y(value)+'" r="4"/>'
  })
  if(c.type==='line'){
   let dots=''
   for(const k of c.lines)for(const r of points){
    let v=r[k]
    if(!Number.isFinite(v)||((k===3||k===4)&&v<0)||v<low||v>high)continue
    dots+='<circle class="plotPoint" fill="'+escapeText(c.colors[k])+'" cx="'+X(r[0])+'" cy="'+Y(v)+'" r="2.5"/>'
   }
   for(const k of forecasts){
    let v=k===1?f.pt:f.ph
    if(v>=low&&v<=high)dots+='<circle class="plotPoint" fill="#858d98" cx="'+X(futureTime)+'" cy="'+Y(v)+'" r="2.5"/>'
   }
   g+='<g class="plotPoints">'+dots+'</g>'
  }
  svg.innerHTML=g
  if(!foot.dataset.pinned&&!foot.classList.contains('showTip'))foot.textContent=''
  const peek=(r,event,pin=false)=>{
   let prediction=r.prediction||(pref.forecast?forecastAt(r[0]):null)
   let visible=c.lines.filter(k=>(k===1||k===2)&&prediction)
   let forecastText=visible.length?'<div class="forecastValue"><b>Dự báo · '+horizon+' phút</b>'+visible.map(k=>{
    let val=k===1?prediction.pt:prediction.ph,actual=r[k]
    return '<div>'+names[k]+' · '+num(val)+(Number.isFinite(actual)?' · Sai số '+num(Math.abs(actual-val)):' · Chưa đến thời điểm đối chiếu')+'</div>'
   }).join('')+'</div>':''
   foot.innerHTML='<button class="closeTip" aria-label="Đóng bảng giá trị">×</button><b>'+clock(r[0])+'</b>'+c.lines.map(k=>'<div>'+names[k]+' · '+num(r[k])+'</div>').join('')+forecastText
   foot.classList.add('showTip')
   let bounds=foot.getBoundingClientRect()
   foot.style.left=Math.max(4,Math.min(innerWidth-bounds.width-4,event.clientX+14))+'px'
   foot.style.top=Math.max(4,Math.min(innerHeight-bounds.height-4,event.clientY+14))+'px'
   if(pin)foot.dataset.pinned='1'
   foot.querySelector('button').onclick=e=>{e.stopPropagation();delete foot.dataset.pinned;foot.classList.remove('showTip')}
  }
  const nearest=e=>{
   let pos=e.clientX-svg.getBoundingClientRect().left
   if(forecasts.length&&Math.abs(X(futureTime)-pos)<20){let r=[futureTime];r.prediction={pt:f.pt,ph:f.ph};return r}
   return points.reduce((m,r)=>Math.abs(X(r[0])-pos)<Math.abs(X(m[0])-pos)?r:m)
  }
  svg.onpointermove=e=>{
   if(c.type==='line'){
    let rect=svg.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,closest=null,best=14
    for(const dot of svg.querySelectorAll('.plotPoint')){
     let distance=Math.hypot(+dot.getAttribute('cx')-x,+dot.getAttribute('cy')-y)
     dot.classList.remove('active')
     if(distance<best){best=distance;closest=dot}
    }
    closest?.classList.add('active')
   }
   if(!foot.dataset.pinned)peek(nearest(e),e)
  }
  svg.onpointerleave=()=>{if(!foot.dataset.pinned)foot.classList.remove('showTip')}
  svg.onclick=e=>{e.stopPropagation();peek(nearest(e),e,true)}

 })
}
function dataGrid(list,keys){
 return '<div class="scroll"><table><thead><tr>'+keys.map(k=>'<th>'+names[k]+'</th>').join('')+'</tr></thead><tbody>'+list.map(r=>'<tr>'+keys.map(k=>'<td>'+(k===0?fmt(r[k]):k===5?alarms(r[k],r[11]||{})||'—':k===3?['Dưới LOW','LOW','MID','HIGH'][r[k]]||'Lỗi':num(r[k],k<3?2:0))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
$('metric').innerHTML=[['Tất cả',0],...names.map((n,i)=>[n,i]).filter(([n,i])=>n&&i>0&&i<9)].map(([n,i])=>'<option value="'+i+'">'+n+'</option>').join('')
const fieldsForData=()=>+$('metric').value?[0,+$('metric').value]:names.map((n,k)=>n&&k<9?k:null).filter(k=>k!==null)
function rangeData(){
 let d=$('day').value,t=Date.parse(d+'T00:00:00')
 return combined().filter(r=>!d||r[0]>=t&&r[0]<t+86400000)
}
function table(idx){
 let all=rangeData().reverse(),n=Math.max(1,Math.ceil(all.length/25))
 page=Math.max(0,Math.min(n-1,idx))
 $('table').innerHTML=dataGrid(all.slice(25*page,25*(page+1)),fieldsForData())
 $('pages').textContent=(page+1)+' / '+n+' · '+all.length+' mẫu trong bộ nhớ xem nhanh'
 $('previous').disabled=!page;$('following').disabled=page===n-1
}
function output(list,keys){download('R12',[keys.map(k=>names[k]),...list.map(r=>keys.map(k=>k?r[k]:new Date(r[0]).toISOString()))])}
function exportData(all=false){output(all?combined():rangeData(),all?names.map((n,k)=>n&&k<9?k:null).filter(k=>k!==null):fieldsForData())}
function exportReport(){output(reportRows,reportKeys)}
async function reportData(){
 const kind=$('kind').selectedIndex,period=$('when').value,t=new Date();t.setHours(0,0,0,0)
 let start=period==='custom'?Date.parse($('from').value+'T00:00:00'):+t-(Number(period)-1)*86400000
 let end=period==='custom'?Date.parse($('to').value+'T23:59:59.999'):Date.now()
 $('reportActions').hidden=true
 if(!(start<end&&end-start<=31*86400000))return toast('Chọn khoảng hợp lệ tối đa 31 ngày')
 let list
 try{list=S.remote?await api('export?start='+start+'&end='+end):rows.filter(r=>r[0]>=start&&r[0]<=end)}catch{return toast('Không lấy được báo cáo')}
 if(kind===2)list=list.filter(r=>r[5])
 if(kind===3)list=list.filter(r=>r[6]||r[5]&8)
 if(!list.length){$('preview').textContent='Không có mẫu phù hợp trong dữ liệu đã lưu.';return}
 reportRows=list;reportKeys=kind===3?[0,3,4,5,6]:names.map((n,k)=>n&&k<9?k:null).filter(k=>k!==null)
 let summary='<h2>Đồ án tốt nghiệp · '+$('kind').selectedOptions[0].textContent+'</h2>'+fmt(list[0][0])+' – '+fmt(list.at(-1)[0])+' · '+list.length+' mẫu'
 for(let k of [1,2,4,7,8]){
  let valid=list.map(r=>r[k]).filter(v=>Number.isFinite(v)&&(k!==4||v>=0))
  if(valid.length)summary+=line(names[k]+' · Min / TB / Max',[valid.reduce((a,b)=>Math.min(a,b)),valid.reduce((a,b)=>a+b)/valid.length,valid.reduce((a,b)=>Math.max(a,b))].map(x=>num(x,2)).join(' / '))
 }
 $('preview').innerHTML=summary+line('Mẫu có cảnh báo',list.filter(r=>r[5]).length)+(kind?dataGrid(list.slice(-200),reportKeys):'')+'<p class="sub">'+(kind?'Bảng hiển thị tối đa 200 mẫu cuối. ':'')+'CSV bao gồm mọi mẫu đã lọc. '+(S.remote?'Nguồn máy chủ.':'Dữ liệu trong phiên đang mở.')+'</p>'
 $('reportActions').hidden=false
}
$('range').value=pref.range;setPlotMode();layout()
document.addEventListener('click',e=>{document.querySelectorAll('.plot footer[data-pinned]').forEach(foot=>{if(!foot.contains(e.target)){delete foot.dataset.pinned;foot.classList.remove('showTip')}})})
window.addEventListener('resize',()=>{updateFold();redraw()})
start()
