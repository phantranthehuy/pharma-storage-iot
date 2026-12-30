const stations={saigon:'sai-gon-DNP280101983DIZI29',cuasot:'cua-sot-DNP280101983DIZI79',bachlong:'bach-long-DNP280101983DIZI93',vanhoa:'van-hoa-DNP280101983DIZI2',sinhton:'sinh-ton-DNP280101983DIZI50'}
const cache=new Map()
export function parseTidePage(html,date){
 const display=html.match(/id="ngayThuyTrieu"[^>]*\bvalue="(\d{2})\/(\d{2})\/(\d{4})"/i)
 if(!display||display[3]+display[2]+display[1]!==date)throw Error('Tide date mismatch')
 const match=html.match(/\bchart\.data\s*=\s*(\[[^;]{1,10000}\])\s*;/)
 if(!match)throw Error('Tide data not found')
 const values=JSON.parse(match[1])
 if(!Array.isArray(values)||values.length!==24||values.some((row,i)=>row.Gio!==i+'h'||!Number.isFinite(row.DoCao)||row.DoCao<0||row.DoCao>30))throw Error('Invalid tide data')
 return values.map(row=>row.DoCao)
}
export async function getTide(date,station="saigon"){
 if(!Object.hasOwn(stations,station))throw Error("Unknown station")
 const endpoint="https://thuydacvietnam.org.vn/thuy-trieu/"+stations[station]+"/"
 const key=station+":"+date
 if(!/^\d{8}$/.test(date))throw Error('Invalid date')
 const ms=Date.parse(date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6,8)+'T00:00:00+07:00')
 const day=new Date(ms+7*3600000).toISOString().slice(0,10).replaceAll('-','')
 if(day!==date||Math.abs(Date.now()-ms)>4*86400000)throw Error('Invalid date')
 const saved=cache.get(key)
 if(saved&&Date.now()-saved.at<3600000)return saved.values
 const response=await fetch(endpoint+date+'.html',{signal:AbortSignal.timeout(8000),redirect:'error'})
 if(!response.ok)throw Error('Tide source unavailable')
 const html=await response.text()
 if(html.length>1500000)throw Error('Tide response too large')
 const values=parseTidePage(html,date)
 if(cache.size>5)cache.clear()
 cache.set(key,{at:Date.now(),values})
 return values
}
