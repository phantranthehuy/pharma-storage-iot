const hydroDataset='https://data.bop.ink/khi-tuong-thuy-van/song-ho-quan-trac-thuy-van/muc-nuoc-va-luu-luong-cac-song-chinh'
let hydroRecords=[],hydroCurrent=null,hydroHistory=[],hydroReady=false,hydroError=''
const normalizePlace=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').toLowerCase().replace(/^(tinh|thanh pho|tp\.?|tp)\s*/,'').replace(/[^a-z0-9]+/g,' ').trim()
function hydroRegion(){
 const n=normalizePlace(placeData.region||placeData.city)
 return ['hcm','ho chi minh city','ho chi minh','sai gon','hochiminh city'].includes(n)?'ho chi minh':n
}
function hydroStationKey(r){return r.region+'|'+r.station}
function hydroChartRows(){
 return hydroHistory.map(v=>{const r=Array(12).fill(null);r[0]=v.time;r[11]=v.value;return r})
}
function updateHydro(){
 const select=$('hydroStation'),label=$('hydroSelectorLabel'),region=hydroRegion()
 hydroCurrent=null;hydroHistory=[]
 const matches=hydroRecords.filter(r=>normalizePlace(r.region)===region)
 const available=[...new Map(matches.map(r=>[hydroStationKey(r),r])).values()]
 select.replaceChildren()
 label.hidden=!available.length
 $('hydroReading').textContent=''
 $('hydroNext').textContent=''
 $('hydroSource').textContent=''
 if(hydroError){$('hydroStatus').textContent=hydroError;redraw();return}
 if(!hydroReady){$('hydroStatus').textContent='Đang tải số liệu quan trắc…';redraw();return}
 if(!available.length){$('hydroStatus').textContent='Chưa có trạm quan trắc cho '+(placeData.region||placeData.city)+'. Nguồn hiện có dữ liệu tại '+([...new Set(hydroRecords.map(r=>r.region))].join(', ')||'chưa rõ khu vực')+'.';redraw();return}
 const regionKey='r12-hydro-station:'+region+':'+locationKey()
 let selected=''
 try{selected=localStorage.getItem(regionKey)||''}catch{}
 select.add(new Option('Chọn trạm theo tỉnh/thành',''))
 const groups=[...new Set(available.map(r=>r.region))].sort((a,b)=>a.localeCompare(b,'vi'))
 for(const group of groups){
  const options=document.createElement('optgroup');options.label=group
  for(const r of available.filter(r=>r.region===group))options.append(new Option(r.station+' · '+r.name,hydroStationKey(r)))
  select.append(options)
 }
 if(!available.some(r=>hydroStationKey(r)===selected))selected=matches.length?hydroStationKey(matches.slice().sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0]):''
 select.value=selected
 $('hydroStatus').textContent=matches.length?'Có '+available.length+' trạm tại địa phương. Tự chọn trạm có bản ghi mới nhất.':'Nguồn chưa có trạm tại địa phương đang chọn. Có '+available.length+' trạm thuộc '+groups.length+' tỉnh/thành khác để tham khảo.'
 if(selected)showHydro(available.find(r=>hydroStationKey(r)===selected))
 else redraw()
}

function showHydro(r){
 if(!r)return
 hydroCurrent=r
 let time=Date.parse(r.date+'T'+r.time+':00+07:00')
 if(!Number.isFinite(time)||!Number.isFinite(r.value))return
 const key='r12-hydro-history:'+hydroStationKey(r)
 let stored=readWeather(key)
 if(!Array.isArray(stored))stored=[]
 stored=stored.filter(v=>Number.isFinite(v.time)&&Number.isFinite(v.value)&&v.time>Date.now()-90*86400000&&v.time<=Date.now()+86400000&&v.time!==time)
 stored.push({time,value:r.value});stored.sort((a,b)=>a.time-b.time)
 hydroHistory=stored.slice(-500);saveWeather(key,hydroHistory)
 const age=Date.now()-time,aged=age>86400000?' · Số liệu đã quá 24 giờ':age< -300000?' · Kiểm tra thời gian nguồn':''
 $('hydroReading').textContent=r.station+' · '+num(r.value,2)+' m · '+fmt(time)+aged
 $('hydroNext').textContent='Số liệu quan trắc tại '+r.region+'; nguồn chưa có dự báo theo giờ.'
 const source=$('hydroSource');source.replaceChildren()
 source.append('Quan trắc qua BOP Data · có thể cập nhật theo ngày · ')
 const link=document.createElement('a');link.href=hydroDataset;link.target='_blank';link.rel='noreferrer';link.textContent='Xem nguồn';source.append(link)
 redraw()
}
$('hydroStation').onchange=()=>{
 const region=hydroRegion(),value=$('hydroStation').value
 try{localStorage.setItem('r12-hydro-station:'+region+':'+locationKey(),value)}catch{}
 updateHydro()
}
async function loadHydro(){
 hydroError='';hydroReady=false
 $('hydroStatus').textContent='Đang tải số liệu trạm…'
 try{
  if(demo||!S?.remote)throw Error('Mở website qua máy chủ R12 để tải số liệu trạm. Bản xem trước và kết nối trực tiếp bo chưa hỗ trợ nguồn này.')
  let data=await api('hydro')
  if(!Array.isArray(data.records))throw Error('Nguồn trả về dữ liệu không hợp lệ.')
  hydroRecords=data.records;hydroReady=true
 }catch(e){hydroRecords=[];hydroReady=true;hydroError=e.message||'Không tải được số liệu trạm.'}
 updateHydro()
}
