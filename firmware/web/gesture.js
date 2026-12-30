function signalPlots(){
 const missing=[7,8].filter(k=>!pref.plots.some(p=>p.lines.includes(k)))
 if(pref.plots.length+missing.length>8)return toast('Cần thêm chỗ trong giới hạn 8 biểu đồ')
 for(const k of missing)pref.plots.push({...basePlot(),plotName:k===7?'Tín hiệu Wi-Fi':'Tín hiệu 4G',lines:[k],width:'1',ymin:k===7?'-110':'0',ymax:k===7?'0':'31'})
 layout()
 $('plot'+pref.plots.findIndex(p=>p.lines.some(k=>k>=7))).scrollIntoView({block:'center',behavior:'smooth'})
}
function bindPlot(el,i,p){
 el.onpointerdown=e=>{
  const handle=e.target.closest('.drag,.handle,.corner,.edge')
  if(!handle||e.target.closest('button')||e.button!==0||!e.isPrimary)return
  e.preventDefault()
  const moving=handle.classList.contains('drag'),box=el.getBoundingClientRect(),original={...p}
  let to=i,frame,x=e.clientX,y=e.clientY
  const label=document.createElement('div')
  label.className='dragLabel';document.body.append(label)
  function update(){
   label.style.left=Math.max(4,Math.min(innerWidth-190,x+14))+'px'
   label.style.top=Math.max(4,y-45)+'px'
   if(moving){
    const target=document.elementFromPoint(x,y)?.closest('.plot')
    if(target){
     $('plot'+to).classList.remove('drop')
     to=Number(target.id.slice(4))
     target.classList.toggle('drop',to!==i)
    }
    label.textContent='Chuyển đến ô '+(to+1)
   }else{
    const neighbors=[...document.querySelectorAll('#plots .plot')].filter(n=>n!==el).map(n=>n.getBoundingClientRect())
    if(!handle.matches('.edge')){
     let height=Math.min(1000,Math.max(320,box.height+y-e.clientY))
     const adjacent=neighbors.filter(r=>r.right>=box.left-20&&r.left<=box.right+20)
     const match=adjacent.find(r=>Math.abs((box.top+height)-r.bottom)<=14&&r.bottom-box.top>=320&&r.bottom-box.top<=1000)
     if(match){height=match.bottom-box.top}
     p.height=String(Math.round(height))
    }
    if(!handle.matches('.handle')&&Math.abs(x-e.clientX)>2){
     const max=$('plots').clientWidth
     let width=Math.min(max,Math.max(315,box.width+x-e.clientX))
     const match=neighbors.find(r=>Math.abs(width-r.width)<=14&&r.width>=315&&r.width<=max)
     if(match){width=match.width}
     p.width=width>=max-8?'4':'px'+Math.round(width)
    }
    redraw()
    label.textContent=el.offsetWidth+' × '+el.offsetHeight+' px'
   }
  }
  function scroll(){
   const dy=y<80?-12:y>innerHeight-55?12:0
   if(dy){window.scrollBy(0,dy);update()}
   frame=requestAnimationFrame(scroll)
  }
  el.setPointerCapture(e.pointerId)
  el.classList.add('changing')
  if(moving)scroll()
  update()
  el.onpointermove=ev=>{x=ev.clientX;y=ev.clientY;update()}
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=ev=>{
   cancelAnimationFrame(frame);label.remove()
   el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=null
   el.classList.remove('changing');$('plot'+to).classList.remove('drop')
   if(ev.type!=='pointerup'){Object.assign(p,original);redraw()}
   else if(moving&&to!==i)movePlot(i,to)
   else storeLayout()
  }
 }
}
