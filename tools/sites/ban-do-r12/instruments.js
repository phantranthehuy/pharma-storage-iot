function clearRead(){held=freeze='';minVal=maxVal=undefined}
function mode(i){
 if(i===device)return
 device=i;clearRead();func=''
 if(i===2&&(!s.scale||amps)){demo('pwm');$('desc').prepend('Đã chuyển sang bài đo điện áp gate TP602. ');return}
 if(amps){$('range').value=250}
 update()
}
function pick(v){
 if(amps&&powerOn)return
 if(!s.scale){mult=v;zero=false;probes=['','']}else $('range').value=v
 clearRead();update()
}
function textAt(x,y,t,size=11,fill='#203341',bold=600){return `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${bold}" text-anchor="middle" dominant-baseline="middle">${t}</text>`}
function point(a,r,cx=210,cy=258){a*=Math.PI/180;return [cx+r*Math.sin(a),cy-r*Math.cos(a)]}
function line(a,r1,r2,color,w){return `<path d="M${point(a,r1)} L${point(a,r2)}" stroke="${color}" stroke-width="${w}"/>`}
function arc(r,c,w){return `<path d="M${point(-46,r)} A${r} ${r} 0 0 1 ${point(46,r)}" fill="none" stroke="${c}" stroke-width="${w}"/>`}
let prev=-46
function analog(n,m,out){
 let row=m===250||m===2.5?250:m===50||m===.5?50:10,omega=!m,angle=n*92-46
 let g=`<svg viewBox="0 0 420 390" style="font-family:Arial"><defs><linearGradient id="glass" x2=".2" y2="1"><stop stop-color="#fffef2"/><stop offset="1" stop-color="#dbe3df"/></linearGradient><radialGradient id="dial"><stop stop-color="#515b60"/><stop offset=".85" stop-color="#303639"/><stop offset="1" stop-color="#101619"/></radialGradient></defs><rect x="2" y="2" width="416" height="204" rx="8" fill="url(#glass)" stroke="#919a99" stroke-width="3"/>`
 g+=arc(223,omega?'#ffdb74':'#e4e8e4',23)+arc(221,'#2d383d',1)
 for(let j of [0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20,25,30,40,50,60,80,100,150,200,500,Infinity]){
 let a=92*20/(20+j)-46,label=[0,1,2,3,5,7,10,20,30,50,100,Infinity].includes(j)
 g+=line(a,221,label?229:225,'#233a41',1)
 if(label)g+=textAt(...point(a,238),isFinite(j)?j:'∞',12)
 }
 g+=textAt(28,89,'Ω',16)
 for(let [i,k] of [250,50,10].entries()){
 let r=195-i*16,hot=!omega&&row===k
 if(hot)g+=arc(r,'#ffda65',16)
 for(let j=0;j<=5;j++)g+=textAt(...point(-46+j*18.4,r),j*k/5,hot?14:12,hot?'#132839':'#657171',hot?800:500)
 }
 g+=arc(204,'#1b3343',1.3)
 for(let j=0;j<=50;j++)g+=line(-46+j*1.84,204,j%5?209:214,'#1a3440',j%5?.9:1.7)
 g+=textAt(27,120,'DCV.A',12)+textAt(393,120,'DCV.A',12)+arc(148,'#b97069',1.2)+arc(133,'#558579',1)+textAt(60,149,'AC 10V',10,'#9c5750')+textAt(359,155,'hFE',11,'#417360')
 for(let j=0;j<=40;j++){g+=line(-46+j*2.3,148,j%4?151:155,'#ba7069',.7)+line(-46+j*2.3,133,137,'#518578',.8)}
 g+=textAt(68,184,'DEPEE',18,'#9e403a',900)+textAt(349,186,'DE-360TRᴇ',16)+textAt(210,155,'20 kΩ / V',10)
 g+=`<path id="needle" d="M210 205V32" stroke="#cb252b" stroke-width="2.2" transform="translate(0 0)"/>`.replace('M210 205','M210 258')
 g+=`<rect x="0" y="206" width="420" height="60" fill="#252d33"/><circle cx="210" cy="206" r="13" fill="#13191c"/><path d="M203 204l14 4" stroke="#777" stroke-width="3"/>`
 let positions=[[-155,'2.5','A'],[-175,'25','A'],[165,'250','A'],[-132,'0.5','V'],[-111,'2.5','V'],[-90,'10','V'],[-69,'50','V'],[-48,'250','V'],[-26,'1000','X'],[0,'OFF','X'],[145,'×1','R'],[125,'×10','R'],[104,'×100','R'],[83,'×1k','R'],[62,'×10k','R']]
 let theta=0
 for(let [a,label,k] of positions){
 let v=parseFloat(label.replace('×','').replace('k','000')),enabled=k===(omega?'R':amps?'A':'V')&&v!==10000,hot=enabled&&v===(omega?mult:m)
 if(hot)theta=a
 let [x,y]=point(a,80,210,297)
 g+=`<g ${enabled?'class="knob" onclick="pick('+v+')"':''}><circle cx="${x}" cy="${y}" r="13" fill="${hot?'#ffd765':'transparent'}"/>${textAt(x,y,label,12,hot?'#182732':enabled?'#ffffff':'#96a2ac')} </g>`
 }
 g+=`<circle cx="210" cy="297" r="62" fill="url(#dial)" stroke="#0d1315" stroke-width="4"/><g transform="rotate(${theta} 210 297)"><rect x="198" y="241" width="24" height="112" rx="8" fill="#11191c" stroke="#555e62"/><path d="M210 246v30" stroke="#ffdc6e" stroke-width="5"/></g>`
 g+=textAt(74,278,'DCV',16,!omega&&!amps?'#ffdc6e':'#becbd0')+textAt(104,365,'DCmA',15,amps?'#ffdc6e':'#becbd0')+textAt(345,299,'Ω',19,omega?'#ffdc6e':'#becbd0')
 for(let [x,c,l] of [[31,'#76838e','COM'],[387,'#ea5651','+']])g+=`<circle cx="${x}" cy="356" r="15" fill="black" stroke="${c}" stroke-width="5"/>`+textAt(x,382,l,12,'white')
 g+=`<g class="knob" onclick="calibrate()"><circle cx="361" cy="236" r="18" fill="#141819" stroke="${omega?'#ffda65':'#777'}" stroke-width="3"/><path d="M352 245l18 -18" stroke="#919791" stroke-width="3"/>${textAt(361,268,'0Ω ADJ',12,omega?'#ffda65':'#abb6bc')}</g></svg>`
 $('instrument').innerHTML=g
 let needle=$('needle');needle.removeAttribute('transform');needle.style.transformOrigin='210px 258px';needle.style.transform='rotate('+angle+'deg)';needle.animate([{transform:'rotate('+prev+'deg)'},{transform:'rotate('+angle+'deg)'}],{duration:240});prev=angle
 $('tools').innerHTML=omega?`<button class="full" onclick="calibrate()">${zero?'✓ Đã chỉnh 0 Ω':'Chập que và chỉnh 0 Ω'}</button>`:''
 $('hint').innerHTML=omega?`<b>Vòng Ω ngoài cùng</b> · Đọc từ phải sang trái, nhân ${mult}. ${bench&&zero&&ok?'Kim ở '+fmt(load/mult)+'.':''}`:`<b>DCV.A · hàng 0–${row}</b> × ${m/row} ${amps?'mA':'V'} ${out.includes(' V')||out.includes(' mA')?'· Kim tại '+fmt(n*row):''}. Vùng vàng chỉ thang đang chọn.`
 $('caption').textContent='KIM · ĐỌC MẪU';$('reading').textContent=out
}
function calibrate(){if(!s.scale){zero=true;probes=['',''];update();$('needle').animate([{transform:'rotate(46deg)'},{transform:'rotate(46deg)'},{transform:'rotate(-46deg)'}],{duration:850})}}
function buttons(arr,current,action){return arr.map(([v,l])=>`<button class="${current===v?'on':''}" onclick="${action}('${v}')">${l}</button>`).join('')}
function setFunc(v){func=v;clearRead();update()}
function hold(){held=held?'':$('reading').textContent;update()}
function digital(valid,reading,lo,hi,d){
 let choices=amps?[['','mA DC']]:!s.scale?[['','Ω'],['beep','Thông mạch']]:[['','V DC'],['ac','V AC RMS'],['hz','Hz'],['duty','Duty %']]
 let val=reading,span=Math.abs(hi-lo),pwm=drive===50&&span>1e-6&&s.type==='pump'
 if(valid){
 if(func==='ac')val=fmt(pwm?span*Math.sqrt(d*(1-d)):0)+' V~'
 if(func==='hz')val=pwm?freq+' Hz':'— Hz'
 if(func==='duty')val=pwm?'50 %':'— %'
 if(func==='beep')val=(bench?load<30:linked)?'BÍP · <30 Ω':'HỞ / ≥30 Ω'
 let a=parseFloat(val.replace(',','.'));if(isFinite(a)&&!held){minVal=Math.min(minVal??a,a);maxVal=Math.max(maxVal??a,a)}
 }
 val=held||val
 $('hint').innerHTML=amps?'Đen COM · Đỏ cổng dòng có cầu chì phù hợp ≥250 mA. Mắc nối tiếp.':!s.scale?'Đen COM · Đỏ VΩ. Thông mạch dùng ngưỡng ví dụ 30 Ω.':'Đen COM · Đỏ VΩ. Trở vào 10 MΩ. '+(func?'Thử TP602 ở PWM 50%. AC RMS chỉ tính phần xoay chiều của xung lý tưởng.':'MIN/MAX lưu các số đọc DC kể từ khi chọn phép đo.')
 $('instrument').innerHTML=`<div id="lcd"><div>${held?'HOLD':'AUTO'}　 ${choices.find(x=>x[0]===func)[1]}</div>${val}</div><div class="keys">${buttons(choices,func,'setFunc')}</div>`
 $('tools').innerHTML=`<div class="row"><button onclick="hold()" class="${held?'on':''}">HOLD</button><button onclick="clearRead();update()">Xóa</button><i></i>MIN ${minVal===undefined?'—':fmt(minVal)} · MAX ${maxVal===undefined?'—':fmt(maxVal)}</div><p>● COM　 <b>● ${amps?'mA / A':'V Ω Hz'}</b></p>`
 $('reading').textContent=val;$('caption').textContent='DMM · MÔ PHỎNG'
}
function opts(values,current,unit,fn){return `<select aria-label="${unit}" onchange="${fn}=+this.value;freeze='';update()">${values.map(v=>`<option value="${v}" ${v===current?'selected':''}>${v} ${unit}</option>`).join('')}</select>`}
function scope(valid,dc,lo,hi,d){
 let diff=['J601.1','J602.1'].includes(s.r),pump=s.type==='pump',ripple=rails.includes(s.r)&&powerOn&&valid,frequency=ripple?(s.r==='TP105'?1500000:s.r==='TP101'?100000:400000):freq
 let delta=hi-lo,pulse=drive===50&&Math.abs(delta)>1e-6&&pump
 let bottom=ripple?dc-.02:pulse?Math.min(lo,hi):dc,top=ripple?dc+.02:pulse?Math.max(lo,hi):dc
 let g='<svg class="scope" viewBox="0 0 400 304">'
 for(let j=0;j<=10;j++)g+=`<path d="M${j*40} 20v256" stroke="#304657"/>`
 for(let j=0;j<=8;j++)g+=`<path d="M0 ${20+j*32}H400" stroke="${j===(ac?4:7)?'#7191a2':'#304657'}"/>`
 let clipped=false
 function trace(fn,mean,color){
 let path='',last
 let samples=Math.min(24000,Math.max(1600,Math.ceil(time*frequency/1e5*20)));for(let j=0;j<=samples;j++){
 let phase=(j/samples*time*10*frequency/1e6+(edge<0?.5:0))%1
 let y=(ac?148:244)-32*(fn(phase)-(ac?mean:0))/div
 if(y<20||y>276)clipped=true
 y=Math.max(20,Math.min(276,y)).toFixed(2)
 if(last!==y){if(last!=null)path+='H'+(400*j/samples).toFixed(2);path+=(last==null?'M0 ':'V')+y;last=y}
 }
 g+=`<path d="${path}H400" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/>`
 }
 if(valid&&!(ripple&&time*frequency/1e5>100)){
 if(diff){
 let v=pump?4.764:4.764,drop=pump?v/(load+.1)*.1:0
 trace(p=>v-(p<d?drop:0),v-drop*d,'#ffda61')
 trace(p=>p<d?0:v,v*(1-d),'#62ccff')
 }
 trace(p=>ripple?dc+.02*Math.sin(2*Math.PI*p):pulse?(p<d?hi:lo):dc,dc,diff?'#ff8ee3':'#ffda61')
 }
 if(valid&&ripple&&time*frequency/1e5>100)g+=textAt(200,115,'Giảm µs/div để thấy ripple',16,'#ffd669')
 g+=textAt(64,10,freeze?'STOP':'RUN · ×10',11,'#7ae9c5')+textAt(302,10,diff?'CH1   CH2   MATH':'CH1   '+(ac?'AC':'DC'),12,'#ffda61')+textAt(200,290,valid?'Min '+fmt(bottom)+' V   Max '+fmt(top)+' V   Vpp '+fmt(top-bottom)+' V':'Chưa có tín hiệu',13,'#b6e6fe')+'</svg>'
 let out=valid?(ripple||pulse?(frequency>=1000?frequency/1000+' kHz':frequency+' Hz'):'DC'):'—'
 let hint=(diff?'CH1 vàng → '+s.r+' · CH2 xanh → '+s.b+' · tím = CH1 − CH2. Hai mass → TP608.':'CH1 → '+s.r+' · Mass → '+s.b+'.')+' '+(clipped?'Vượt màn hình, tăng V/div. ':'')+(ripple?'Ripple sin 40 mVpp giả định. Thử AC, 0,01 V/div và 0,5 µs/div.':pump?'PWM giả định. Chọn 50% để thấy xung. TP604 là giá trị sau ổn định.':'Mức DC lý tưởng.')+' Min/Max tính cho tín hiệu gốc.'
 $('hint').textContent=freeze?freeze.hint:hint
 $('instrument').innerHTML=freeze?freeze.g:g
 $('reading').textContent=freeze?freeze.out:out
 $('caption').textContent=freeze?'STOP · GIỮ ẢNH':'SCOPE · TẦN SỐ'
 $('tools').innerHTML=`<div class="row stretch">${opts([.01,.05,.1,.5,1,2,5],div,'V/div','div')}${opts([.1,.5,1,5,20,50,100,200,500,1000],time,'µs/div','time')}</div><div class="keys"><button onclick="ac=!ac;freeze='';update()">${ac?'AC':'DC'} coupling</button><button onclick="edge*=-1;freeze='';update()">Pha ${edge===1?'0°':'180°'}</button><button id="run">${freeze?'▶ RUN':'Ⅱ STOP'}</button></div>`
 $('run').onclick=()=>{freeze=freeze?'':{g:g.replace('RUN · ×10','STOP'),hint,out};update()}
}
function update(){
 draw();setup()
 let t=s.type,m=+$('range').value,R=device?1e7:m*20000,d=drive/100,I=4.764/(load+.1),raw=2*I*d
 let value={TP607:4.764-I*.1*d,TP602:3.318*d,TP601:4.764*(1-d),TP603:raw,TP604:raw*R/(R+10000),TP401:5.978*d}
 rails.forEach((k,i)=>value[k]=vals[i])
 let voltage=value[s.r]??3.318
 if(t==='usb')voltage=powerOn?3*R/(R+60000):0
 if(t==='float'){let a=load===999999?10000:10000*load/(10000+load);voltage=3.318*a/10000*R/(R+a+1000)}
 if(s.r==='J601.1')voltage=I*load*d
 if(t==='buzz')voltage=4.764*d
 if(amps)voltage=I*d*1000
 let [lo,hi]=({TP607:[4.764,4.764-I*.1],TP602:[0,3.318],TP601:[4.764,0],TP603:[0,2*I],'J601.1':[0,I*load]})[s.r]||[voltage,voltage]
 if(t==='pump'){
 $('info').textContent=s.info+' I trung bình ≈ '+Math.round(I*d*1000)+' mA · P tải ≈ '+fmt(I*I*load*d)+' W. Bỏ qua sụt áp dây, đồng hồ và MOSFET. Giữ tải giả đến khi scope thật xác nhận đỉnh TP607 và J601 kể cả sai số ≤5 V.'
 if(device)$('setup').insertAdjacentHTML('beforeend','<div class="row">PWM '+opts([500,1000,2000],freq,'Hz','freq')+'</div>')
 }
 $('loop').innerHTML=''
 if(t==='input'){
 let a=(.5+(extras>0?4.764**2/24:0)+(extras>1?6*.4:0))/(14.6*.88)
 $('loop').innerHTML='<div id="lcd"><div>NGUỒN BÀN · MINH HỌA</div>'+(powerOn?'15 V　'+fmt(a*1000):'OFF　0')+' mA</div><p>Giả định bo tiêu thụ 0,5 W, hiệu suất 88%, sau bảo vệ 14,6 V. Tải 24 Ω ở 4,764 V. LTE giả định 6 V × 0,4 A. I vào = tổng công suất tải / (14,6 × 0,88).</p>'
 }
 let connected=probes[0]===s.b&&probes[1]===s.r,valid=false,msg='',out='—',n=0;ok=false
 let diff=device===2&&['J601.1','J602.1'].includes(s.r)
 $('range').style.display=device?'none':''
 $('range').disabled=amps&&powerOn
 $('all').disabled=bench
 ;[...$('tabs').children].forEach((b,i)=>b.classList.toggle('on',i===device))
 if(device===2){$('black').textContent=(diff?'CH2':'Mass')+' · '+(probes[0]||'Chọn');$('red').textContent='CH1 · '+(probes[1]||'Chọn')}
 $('target').innerHTML=device===2?(diff?'CH2 → '+s.b+' · CH1 → '+s.r+' · <b>Hai mass → TP608</b>':'Mass → '+s.b+' · CH1 → '+s.r):'<b>Đen</b> → '+pin(s.b)+'　<b class="red">Đỏ</b> → '+pin(s.r)+' · '+(amps?'DCmA 250':m?'DCV '+s.scale+' V':'Ω')
 if(amps){
 $('loop').innerHTML=circuit(connected&&linked&&attached&&powerOn&&drive,I*d)
 $('power').disabled=!powerOn&&(!connected||!attached||!linked||(!device&&m!==250))
 $('wire').insertAdjacentHTML('beforeend','<p class="red"><b>+4V8 → JP601.1 → (+) mA → COM → JP601.2 → tải</b><br>Tháo cầu nối JP601. Không đo dòng khi mắc song song. Chỉ dùng điện trở giả tải.</p>')
 }
 if(!m&&!device&&!zero)msg='Chập hai que rồi chỉnh 0 Ω bằng nút dưới mặt đồng hồ.';else if(!connected)msg=probes.every(Boolean)?'Sai điểm hoặc đảo cực. Kiểm tra lại trước khi đo.':'Đặt hai que theo nhãn trên hình hoặc chọn “Đặt cả hai”.'
 else if(!m){
 if(!device&&!zero)msg='Nhấn 0Ω ADJ để mô phỏng chỉnh 0 rồi đặt lại que.'
 else{
 valid=true;n=bench?20/(20+load/mult):linked?1:0
 out=bench?load+' Ω':linked?'≈ 0 Ω':device?'OL':'Kim lùi'
 ok=bench||!linked;msg=bench?'Điện trở đã tách khỏi bo. Thử đổi hệ số nhân để kim gần giữa thang.':linked?'Gần 0 Ω kéo dài. Không cấp nguồn. Tắt giả lập chập để thử lại.':'Mô phỏng tụ đã nạp, không có chập. OL chỉ là ví dụ.'
 }
 }
 else if((t&&t!=='input'&&!attached)||(s.jp&&!linked))msg='Tắt 15 V rồi '+(!attached?'thiết lập tải tại '+s.conn:amps?'tháo cầu nối JP601.':'đóng '+s.jp)+'.'
 else if(amps&&!device&&m!==250)msg='Dòng tải vượt thang này. Chọn DCmA 250 trước khi cấp điện.'
 else if(!powerOn){voltage=lo=hi=0;valid=true;out=amps?'0 mA':'0 V';msg=t==='usb'?'Chỉ có USB · gần 0 V. Bật 15 V để so sánh.':'Bật nguồn 15 V để đọc kết quả.'}
 else if(!device&&voltage>m){msg='Quá thang. Tắt nguồn và chọn DCV cao hơn.';out='Quá thang';n=1}
 else{
 valid=true;n=Math.min(1,voltage/m);out=fmt(voltage)+(amps?' mA':' V')
 if(!device&&m!==s.scale)msg='Chọn DCV '+s.scale+' V để luyện đọc đúng thang.'
 else if(s.jp&&!drive)msg='Đang tắt tải. '+(t==='pump'?'Chọn PWM 50% hoặc 100%.':'Nhấn Bật trong khung tải.')
 else{ok=true;msg=drive===50&&device!==2&&!func?'Giá trị trung bình PWM.':'Đúng thao tác mô phỏng.'}
 }
 if(device===0)analog(n,m,out)
 if(device===1)digital(valid,out,lo,hi,d)
 if(device===2){
 if(s.r==='TP604'&&drive&&valid)$('setup').insertAdjacentHTML('beforeend','<button class="full" onclick="rc=!rc;clearRead();update()">TP604 · '+(rc?'Xem DC ổn định':'Xem đáp ứng 100 ms')+'</button>')
 if(rc&&valid&&powerOn&&drive&&s.r==='TP604')rcView(voltage)
 else scope(valid,voltage,lo,hi,d)
 }
 $('notice').textContent=msg;$('notice').className=ok?'good':'';$('next').disabled=!ok;$('next').textContent=index===steps.length-1?'Hoàn thành':'Tiếp →';deck()
}
function demo(key){
 device=['amps','res'].includes(key)?0:key==='input'?1:2
 let id={amps:'JP601.1',pwm:'TP602',diff:'J601.1',rc:'TP604',res:'B'}[key]
 go(steps.findIndex(a=>key==='input'?a.type==='input':key==='ripple'?a.r==='TP107'&&a.scale:a.r===id))
 probes=[s.b,s.r];attached=linked=powerOn=!bench;zero=bench
 drive=key==='amps'||key==='rc'?100:key==='pwm'||key==='diff'?50:0
 rc=key==='rc';freq=1000
 if(key==='ripple'){time=.5;div=.01;ac=true}
 if(key==='input')extras=1
 update()
 $('desc').prepend('Ví dụ đã đấu sẵn. Nhấn “Làm lại bước” để tự mắc. ')
 window.scrollTo(0,0)
}
function circuit(live,a){
 return `<svg viewBox="0 0 450 124"><rect width="450" height="124" rx="12" fill="#122c3c"/>
 <path d="M36 78V37H173" stroke="#fa7468" fill="none" stroke-width="3"/><path d="M277 37H411V91H36V78" stroke="#8caabc" fill="none" stroke-width="3"/>
 ${live?'<path d="M36 78V37H411V91H36V78" fill="none" stroke="#6beac4" stroke-dasharray="6 10" stroke-width="3"><animate attributeName="stroke-dashoffset" from="16" to="0" dur=".65s" repeatCount="indefinite"/></path>':''}
 <rect x="173" y="14" width="104" height="46" rx="8" fill="#cae6d5"/>
 ${textAt(225,37,live?fmt(a*1000)+' mA':'0 mA',15)}
 ${textAt(108,23,'JP601.1 · đỏ',13,'#ff9283')}${textAt(342,23,'COM · JP601.2',13,'#edf4fa')}
 <rect x="148" y="76" width="154" height="30" fill="#ffe1a2" rx="5"/>${textAt(225,91,'J601 · '+load+' Ω',14)}
 ${textAt(37,62,'+4V8',12,'white')}${textAt(389,66,'F601 / R610',12,'white')}${textAt(79,109,'Q601 → GND',11,'white')}</svg><p>Đường đi dòng tải giản lược. Khi đổi đồng hồ thật phải tắt nguồn trước. Dòng đi vào cổng dương, ra COM rồi qua nhánh tải. Số hiển thị là trung bình.</p>`
}
function rcView(v){
 let g='<svg viewBox="0 0 400 280" class="scope">'
 for(let j=0;j<=10;j++)g+=`<path d="M${j*40} 20v220" stroke="#354958"/>`
 for(let j=0;j<=5;j++)g+=`<path d="M0 ${240-44*j}h400" stroke="#354958"/>`
 let k=440*v
 g+=`<path d="M0 ${240-k}H400" stroke="#64c7f6" stroke-dasharray="4 5"/><path d="M80 20V240" stroke="#8aeec9" stroke-dasharray="4 3"/><path fill="none" stroke="#ffdb75" stroke-width="2.4" d="M0 240 ${Array.from({length:400},(_,i)=>'L'+i+' '+(240-k*(1-Math.exp(-i/80)))).join(' ')}"/>${textAt(99,12,'τ = 100 ms',12,'#8aeec9')}${textAt(205,259,'0 → 500 ms     50 ms/div     0,1 V/div',13,'white')}</svg>`
 $('instrument').innerHTML=g;$('tools').innerHTML='<p>Vàng · TP604 sau lọc. Xanh · mức ổn định. Bước tải từ 0 đến mức PWM đã chọn.</p>'
 $('hint').textContent='CH1 → TP604, mass → TP608. R613 × C610 = 100 ms. Sau 100 ms đạt 63,2% ≈ '+fmt(v*.632)+' V. Sau 500 ms đạt khoảng 99,3%.'
 $('caption').textContent='RC · GIÁ TRỊ CUỐI';$('reading').textContent=fmt(v)+' V'
}
function probeName(i){
 return device===2?(i?'CH1':['J601.1','J602.1'].includes(s.r)?'CH2':'Mass'):(i?'Đỏ':'Đen')
}
function deck(){
 let lock=amps&&powerOn
 $('power').setAttribute('role','switch');$('power').setAttribute('aria-checked',powerOn)
 ;['black','red'].forEach((k,i)=>{
 let b=$(k);b.disabled=lock;b.textContent=probeName(i)+(probes[i]?' ✓ '+probes[i]:' → '+(i?s.r:s.b));b.setAttribute('aria-pressed',which===i)
 })
 $('pair').disabled=lock;$('lift').disabled=lock||!probes.some(Boolean)
 $('live').textContent=$('reading').textContent==='—'?'Chưa đo':$('reading').textContent
 let m=+$('range').value
 let choices=m?[...$('range').options].map(o=>+o.value):[1,10,100,1000]
 $('scaleKeys').innerHTML=device?'':'<b>'+(amps?'DCmA':m?'DCV':'Ω')+'</b>'+choices.map(v=>'<button '+(lock?'disabled':'')+' class="'+((m||mult)===v?'on':'')+'" onclick="pick('+v+')">'+(m?'':'×')+v+'</button>').join('')+(m?'':'<button onclick="calibrate()">'+(zero?'✓ ':'')+'Chỉnh 0 Ω</button>')
 if(!powerOn&&s.jp&&!attached)$('notice').textContent='Chọn tải rồi nhấn Gắn '+({pump:'tải',buzz:'còi',lte:'LTE'}[s.type])+' tại '+s.conn+'.'
 else if(!powerOn&&s.jp&&!linked)$('notice').textContent=amps?'Nhấn JP601 · Tháo cầu để mắc đồng hồ nối tiếp.':'Nhấn '+s.jp+' · Đóng cầu để nối tải.'
 else if(powerOn&&s.jp&&!attached)$('notice').textContent='Tắt 15 V để gắn tải.'
 else if(powerOn&&ok&&s.jp)$('notice').textContent='Đang đo · Tắt 15 V trước khi đổi tải hoặc jumper.'
 if(amps&&powerOn)$('report').querySelector('.muted').textContent='Tắt nguồn để di chuyển que đo.';else $('report').querySelector('.muted').textContent='Chọn que rồi chạm nhãn trên bo. Kéo thân que để đổi điểm đo.';if(!$('range').value||!m)$('power').title='Đo Ω khi đã ngắt mọi nguồn.'
 else $('power').title=$('power').disabled?$('notice').textContent:'Bật hoặc tắt nguồn 15 V'
}
