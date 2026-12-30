const readWeather=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function saveWeather(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let placeData=readWeather('r12-place')||{city:'TP.HCM',lat:10.8231,lon:106.6297}
let weather=readWeather('r12-weather'),pendingWeather,started=false,offline=false
const hhmm=t=>new Date(t).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})
const locationKey=()=>placeData.lat+','+placeData.lon
$('place').onclick=()=>{
 for(const k of ['city','lat','lon'])$(k).value=placeData[k]
 selectedCity=placeData.city;selectedRegion=placeData.region||'';$('placeResults').classList.remove('selected');$('placeResults').textContent='';$('locationBox').showModal()
}
for(const id of ['hydroLocation','tideLocation'])$(id).onclick=()=>$('place').click()
for(const id of ['lat','lon'])$(id).addEventListener('input',()=>{selectedRegion='';selectedCity=''})
let placeQuery=0,selectedCity='',selectedRegion=''
$('city').addEventListener('input',()=>{placeQuery++;selectedCity='';selectedRegion='';$('placeResults').classList.remove('selected');$('placeResults').textContent=''})
$('city').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('findPlace').click()}})
$('findPlace').onclick=async()=>{
 const query=$('city').value.trim(),seq=++placeQuery
 if(query.length<2){$('placeResults').textContent='Nhập ít nhất 2 ký tự.';return}
 $('placeResults').classList.remove('selected');$('placeResults').textContent='Đang tìm…'
 try{
  const q=new URLSearchParams({name:query,count:'8',language:'vi',format:'json'})
  const response=await fetch('https://geocoding-api.open-meteo.com/v1/search?'+q,{credentials:'omit',referrerPolicy:'no-referrer'})
  if(!response.ok)throw Error()
  const data=await response.json()
  if(seq!==placeQuery)return
  $('placeResults').replaceChildren()
  const matches=(data.results||[]).filter(x=>Number.isFinite(x.latitude)&&Number.isFinite(x.longitude))
  if(!matches.length){$('placeResults').textContent='Không tìm thấy. Thử tên khác hoặc nhập tọa độ thủ công.';return}
  for(const x of matches){
   const button=document.createElement('button')
   button.type='button'
   button.textContent=[x.name,x.admin1,x.country].filter((v,i,a)=>v&&a.indexOf(v)===i).join(', ')
   button.onclick=()=>{
    $('city').value=x.name;selectedCity=x.name;selectedRegion=x.admin1||'';$('lat').value=x.latitude;$('lon').value=x.longitude
    $('placeResults').textContent='Đã chọn '+button.textContent;$('placeResults').classList.add('selected')
   }
   $('placeResults').append(button)
  }
 }catch{if(seq===placeQuery)$('placeResults').textContent='Không tìm được địa điểm. Kiểm tra Internet hoặc nhập tọa độ thủ công.'}
}
$('locationForm').onsubmit=e=>{
 e.preventDefault()
 if(!selectedCity&&!$('locationForm details').open){$('placeResults').textContent='Hãy tìm và chọn địa điểm trước khi lưu.';return}
 placeData={city:$('city').value.trim(),lat:+$('lat').value,lon:+$('lon').value,region:selectedCity?selectedRegion:''}
 saveWeather('r12-place',placeData)
 $('locationBox').close();weather=null;offline=false;drawWeather();loadWeather();updateHydro();loadTide()
}
function condition(code,day){
 if(code===0)return day?'☀️ Trời quang':'🌙 Trời quang'
 if(code===1||code===2)return day?'🌤️ Mây rải rác':'☁️ Ít mây'
 if(code===3)return '☁️ Nhiều mây'
 if(code===45||code===48)return '🌫️ Sương mù'
 if(code>=51&&code<=57)return '🌦️ Mưa phùn'
 if(code>=61&&code<=67)return '🌧️ Có mưa'
 if(code>=80&&code<=82)return '🌦️ Mưa rào'
 if(code>=95)return '⛈️ Dông'
 if(code>=71&&code<=86)return '🌨️ Có tuyết'
 return '🌡️ Thời tiết'
}
function describe(s){
 return condition(s.weather_code,s.is_day)+' · '+num(s.temperature_2m)+' °C · '+num(s.relative_humidity_2m,0)+'% RH'
}
function drawWeather(){
 const now=Date.now(),target=forecastTarget()
 document.querySelector('.weatherForecast b').textContent='Ngoài trời · '+durationLabel()
 $('targetTime').textContent='Khoảng '+hhmm(target)
 $('place').textContent='⌖ '+placeData.city+' ✎'
 $('wxNext').textContent='Chưa có dự báo'
 $('outside').textContent=offline?'Không tải được thời tiết · Thử lại ↻':'Đang tải thời tiết…'
 if(!weather||weather.key!==locationKey()||now-weather.at>3600000)return
 const {current, hourly:h}=weather.data
 const stale=offline||now-weather.at>20*60000
 $('outside').textContent=(stale?'Đã lưu · ':'')+describe(current)+' · '+hhmm(current.time*1000)
 const i=h.time.findIndex(t=>t>=target/1000)
 if(i<=0)return
 const f=(target/1000-h.time[i-1])/(h.time[i]-h.time[i-1])
 const sample={}
 for(const k of ['temperature_2m','relative_humidity_2m']){
  const a=h[k][i-1],b=h[k][i]
  if(!Number.isFinite(a)||!Number.isFinite(b))return
  sample[k]=a+(b-a)*f
 }
 for(const k of ['weather_code','is_day'])sample[k]=h[k]?.[f<.5?i-1:i]
 const prob=h.precipitation_probability?.[i]
 $('wxNext').textContent=(stale?'Đã lưu · ':'')+describe(sample)+(Number.isFinite(prob)?' · Khả năng mưa '+prob+'%':'')
}
async function loadWeather(){
 pendingWeather?.abort()
 const req=pendingWeather=new AbortController(),timer=setTimeout(()=>req.abort(),10000)
 const vars='temperature_2m,relative_humidity_2m,weather_code,is_day'
 const params=new URLSearchParams({latitude:placeData.lat,longitude:placeData.lon,current:vars,hourly:vars+',precipitation_probability',timeformat:'unixtime',forecast_days:2,timezone:'auto'})
 try{
  const res=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal:req.signal,credentials:'omit',referrerPolicy:'no-referrer'})
  const data=await res.json()
  if(!res.ok||!Number.isFinite(data.current?.time)||!['time','temperature_2m','relative_humidity_2m'].every(k=>Array.isArray(data.hourly?.[k])))throw Error()
  if(req!==pendingWeather)return
  weather={key:locationKey(),at:Date.now(),data};offline=false;saveWeather('r12-weather',weather)
 }catch{if(req===pendingWeather)offline=true}
 finally{clearTimeout(timer);drawWeather()}
}
const horizons=[5,10,20,30,60]
let horizon=10
try{let h=Number(localStorage.getItem('r12-horizon'));if(horizons.includes(h))horizon=h}catch{}
function forecastData(s,h){
 if(Array.isArray(s.fc)&&s.fc.length===75){
  let a=s.fc.slice(horizons.indexOf(h)*15,horizons.indexOf(h)*15+15)
  return {ready:a[0],n:a[1],pt:a[2],ph:a[3],scored:a[4],et:a[5],eh:a[6],bt:a[7],bh:a[8],support:a[9],cases:a[10],correct:a[11],wet:a.slice(12,15)}
 }
 if(h===10)return {ready:s.ready,n:s.n,pt:s.pt,ph:s.ph,scored:s.scored,et:s.et,eh:s.eh,bt:s.bt,bh:s.bh,support:s.support,cases:s.cases,correct:s.correct,wet:s.wet}
 if(h===60&&s.n60!=null)return {ready:s.ready60,n:s.n60,pt:s.pt60,ph:s.ph60,scored:s.scored60,et:s.et60,eh:s.eh60,support:s.support60,wet:s.wet60}
 return null
}
function demoForecast(t,h,scenario){
 return horizons.flatMap((mins,i)=>[+(scenario!==4),100-i*9,t+mins*.015,h+mins*.037,45-i*4,.2+i*.1,1+i*.3,.3+i*.1,1.4+i*.3,25,60,49,...(scenario===2?[.98,.95,.78]:[.91,.31,.08])])
}
function selectHorizon(h){
 horizon=h
 try{localStorage.setItem('r12-horizon',String(h))}catch{}
 renderForecast(S);drawWeather();drawTide()
}
function durationLabel(){return horizon===60?'1 giờ':horizon+' phút'}
function forecastTarget(){
 const row=rows.at(-1)
 return (row&&S&&Number.isFinite(S.forecastAge)?row[0]-S.forecastAge*1000:Date.now())+horizon*60000
}
function renderForecast(s){
 const target=forecastTarget()
 $('targetIndoor').textContent='Dự báo lúc '+hhmm(target)+' · '+new Date(target).toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'})+' · '+durationLabel()
 if(started){drawWeather();drawTide()}
 $('horizons').innerHTML=horizons.map(h=>'<button type="button" class="'+(h===horizon?'sel':'')+'" aria-pressed="'+(h===horizon)+'" onclick="selectHorizon('+h+')">'+(h===60?'1 giờ':h+' phút')+'</button>').join('')
 const f=forecastData(s,horizon),stale=s.age>40||s.forecastAge>90||!$('connection').hidden
 const reasons=[]
 if(f?.ready)for(const [v,lo,hi,label,u] of [[f.pt,s.low,s.high,'Nhiệt độ',' °C'],[f.ph,s.rhLow,s.rhHigh,'Độ ẩm','% RH']]){
  if(v>hi||v<lo)reasons.push(label+(v>hi?' có thể vượt ':' có thể dưới ')+num(v>hi?hi:lo)+u)
 }
 const risk=reasons.length
 const waiting=stale?'Dữ liệu cũ':!f?'Cần cập nhật firmware':!s.valid?'Mất SHT30':''
 $('future').innerHTML=(waiting?'<p>'+waiting+'</p>':f.ready?'<div class="num">'+num(f.pt)+' °C · '+num(f.ph)+'% RH</div>':'<p>Đang học · '+f.n+'/30 cặp mẫu</p>')+(!waiting&&risk?'<p class="pill warn">'+reasons.join('<br>')+'</p>':'')+(!waiting&&f?.scored?'<small>MAE nhiệt / ẩm · '+num(f.et,2)+' °C / '+num(f.eh,2)+' %RH<br>Giữ nguyên số đo · '+num(f.bt,2)+' / '+num(f.bh,2)+' · '+f.scored+' lần đối chiếu</small>':'<small>Chưa có sai số đối chiếu</small>')+'<h2 style="margin-top:15px">Xác suất vượt ngưỡng mực nước</h2>'+(!stale&&f?.support>=20&&s.level>=0&&f.wet?f.wet.map((p,i)=>'<div class="row">'+['LOW','MID','HIGH'][i]+'<i></i>'+num(p*100,0)+'%</div><div class="bar"><div style="width:'+num(p*100,0)+'%"></div></div>').join(''):'Chưa đủ mẫu hoặc dữ liệu cũ')+'<p class="sub">'+(f?.cases!=null?'Dự báo đúng mức nước '+f.correct+'/'+f.cases+' lần. ':'')+'Chỉ tham khảo.</p>'
}
function forecastPanel(){
 if(!started){
  started=true;drawWeather()
  if(!weather||weather.key!==locationKey()||Date.now()-weather.at>=900000)loadWeather()
  setInterval(drawWeather,60000);setInterval(loadWeather,900000)
  window.addEventListener('online',loadWeather)
  loadHydro();loadTide();setInterval(loadHydro,900000);setInterval(loadTide,3600000);setInterval(drawTide,60000)
 }
}
