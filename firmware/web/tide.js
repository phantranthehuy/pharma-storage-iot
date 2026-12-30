const tideStations=[{id:'saigon',name:'Sài Gòn',lat:10.7833,lon:106.7},{id:'cuasot',name:'Cửa Sót',lat:18.4667,lon:105.9},{id:'bachlong',name:'Bạch Long',lat:20.2167,lon:106.65},{id:'vanhoa',name:'Vạn Hoa',lat:21.2,lon:107.55},{id:'sinhton',name:'Sinh Tồn',lat:9.8833,lon:114.3333}]
function nearestTide(){
 const distance=s=>Math.hypot((s.lat-placeData.lat)*111,(s.lon-placeData.lon)*111*Math.cos(placeData.lat*Math.PI/180))
 const station=tideStations.slice().sort((a,b)=>distance(a)-distance(b))[0]
 return distance(station)<=100?{...station,km:Math.round(distance(station))}:null
}
let tideRequest=0
let tidePoints=[],tideMessage=''
function tideChartRows(){
 return tidePoints.map(v=>{const r=Array(13).fill(null);r[0]=v.time;r[12]=v.value;return r})
}
function tideAt(time){
 const index=tidePoints.findIndex(p=>p.time>=time)
 if(index<0)return null
 const next=tidePoints[index]
 if(next.time===time)return next.value
 if(!index)return null
 const previous=tidePoints[index-1]
 if(next.time-previous.time!==3600000)return null
 return previous.value+(next.value-previous.value)*(time-previous.time)/3600000
}
function drawTide(){
 const station=nearestTide(),covered=!!station
 $('tideCard').querySelector('small').hidden=!covered
 if(!covered){
  $('tideStatus').textContent='Chưa tích hợp trạm dự báo cho '+(placeData.region||placeData.city)+'.'
  $('tideReading').textContent=''
  $('tideNext').textContent='Chưa có dự báo triều tại vị trí này.'
  return
 }
 const now=Date.now(),current=tideAt(now),future=tideAt(forecastTarget())
 $('tideStatus').textContent=tideMessage||station.name+' · cách khoảng '+station.km+' km · dự báo theo giờ'
 $('tideReading').textContent=Number.isFinite(current)?'Ước tính lúc '+hhmm(now)+' · '+num(current,2)+' m (nội suy)':'Chưa có giá trị cho thời điểm hiện tại'
 $('tideNext').textContent=Number.isFinite(future)?'Thủy triều '+station.name+' lúc '+hhmm(forecastTarget())+' · '+num(future,2)+' m · nội suy từ dự báo theo giờ':'Thủy triều '+station.name+' lúc '+hhmm(forecastTarget())+' · Chưa có dữ liệu phù hợp'
}
async function loadTide(){
 const request=++tideRequest
 tideMessage=''
 const station=nearestTide()
 tidePoints=[]
 if(!station){tidePoints=[];drawTide();redraw();return}
 drawTide()
 if(demo||!S?.remote){tidePoints=[];tideMessage='Kết nối máy chủ R12 có Internet để tải bảng thủy triều Sài Gòn.';drawTide();redraw();return}
 $('tideStatus').textContent='Đang tải bảng thủy triều…'
 const vnDate=offset=>new Date(Date.now()+7*3600000+offset*86400000).toISOString().slice(0,10).replaceAll('-','')
 const dates=[vnDate(0),vnDate(1)]
 const results=await Promise.allSettled(dates.map(date=>api('tide?date='+date+'&station='+station.id)))
 if(request!==tideRequest)return
 const values=[]
 results.forEach((result,index)=>{
  if(result.status!=='fulfilled')return
  const {date,values:hours}=result.value
  if(date!==dates[index]||!Array.isArray(hours)||hours.length!==24||!hours.every(Number.isFinite))return
  const base=Date.parse(date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6,8)+'T00:00:00+07:00')
  hours.forEach((value,hour)=>values.push({time:base+hour*3600000,value}))
 })
 tidePoints=values.sort((a,b)=>a.time-b.time)
 if(!tidePoints.length)tideMessage='Không có bảng thủy triều hợp lệ cho trạm '+station.name+'. Vui lòng thử lại.'
 else if(results.some(r=>r.status==='rejected'))tideMessage='Thiếu một ngày dữ liệu. Chỉ hiển thị giờ có trong bảng nguồn.'
 drawTide();redraw()
}
