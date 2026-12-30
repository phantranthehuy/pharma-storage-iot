from pathlib import Path
p=Path('lab.html')
s=p.read_text().replace('</header>','''</header>
<div id="quick"><strong>Thử nhanh</strong><button onclick="demo('amps')">Đo dòng mA</button><button onclick="demo('input')">Dòng nguồn</button><button onclick="demo('pwm')">Xung PWM</button><button onclick="demo('diff')">CH1 − CH2</button><button onclick="demo('ripple')">Ripple</button><button onclick="demo('rc')">Lọc RC</button><button onclick="demo('res')">Đo Ω</button></div>''').replace('</style>','''#quick{display:flex;align-items:center;gap:7px;overflow:auto;padding:9px 2%;background:white;border-bottom:1px solid #dae4eb;white-space:nowrap}#quick button{font-size:13px;padding:7px 12px}#quick button:first-of-type{background:#007868;color:white}#quick strong{font-size:13px;margin-right:5px}#loop{margin-top:9px}#loop svg{width:100%;display:block}#loop p{font-size:13px;color:#496070}
@media(max-width:810px){#quick{flex-wrap:wrap;gap:5px}#quick button{font-size:12px;padding:5px 8px}}
</style>''').replace('<div id="wire"></div>','<div id="wire"></div><div id="loop"></div>')
s=s.replace("let device=0","""steps.splice(17,0,steps.splice(21,1)[0]);steps[17].group='04 · Tải giả bơm';steps[17].name='Đo dòng mA · JP601'
add('07 · Nguồn bàn','Dòng vào 15 V','TP101','TP102',50,'Đọc dòng trên nguồn bàn 15 V cấp vào J101. VOM ở DCV đo TP101. Giữ giới hạn dòng phù hợp, không chuyển VOM sang mA.','Ví dụ cân bằng công suất. Không dùng làm ngưỡng giới hạn dòng hoặc dự báo dòng đỉnh.','input','J101')
let extras=0,rc=false
let device=0""")
s=s.replace('index=i;s=steps[i];','rc=false;extras=0;index=i;s=steps[i];').replace("JSON.parse(localStorage.r12lab)","JSON.parse(localStorage.r12lab2||localStorage.r12lab);if(!localStorage.r12lab2)for(let map of [notes,finished])for(let j=20;j>=17;j--)if(j in map){map[j+1]=map[j];delete map[j]}").replace("localStorage.r12lab=","localStorage.r12lab2=")
s=s.replace("if(bench)html=", """if(t==='input')html='<b>Nguồn bàn · 15 V</b><div class="row stretch">'+['Bo','+ Tải 24 Ω','+ LTE'].map((l,j)=>'<button '+off+' class="'+(extras===j?'on':'')+'" onclick="extras='+j+';update()">'+l+'</button>').join('')+'</div>Chọn cấu hình khi tắt nguồn. Mỗi mức thêm tải vào mức trước.'
 else if(bench)html=""")
s=s.replace('function toggle(){','function toggle(){if(s.type==="input")attached=true;')
s=s.replace('if(k===s.conn&&s.type&&','if(k===s.conn&&s.type&&s.type!=="input"&&')
s=s.replace('function go(i){','function go(i){$("tip").hidden=true;')
p.write_text(s)
p=Path('instruments.js')
s=p.read_text().replace('textAt(380,125','textAt(393,120').replace("textAt(41,125","textAt(27,120").replace('textAt(210,145','textAt(210,155')
s=s.replace('let connected=',"""$('loop').innerHTML=''
 if(t==='input'){
 let a=(.5+(extras>0?4.764**2/24:0)+(extras>1?6*.4:0))/(14.6*.88)
 $('loop').innerHTML='<div id="lcd"><div>NGUỒN BÀN · MINH HỌA</div>'+(powerOn?'15 V　'+fmt(a*1000):'OFF　0')+' mA</div><p>Giả định bo tiêu thụ 0,5 W, hiệu suất 88%, sau bảo vệ 14,6 V. Tải 24 Ω ở 4,764 V. LTE giả định 6 V × 0,4 A. I vào = tổng công suất tải / (14,6 × 0,88).</p>'
 }
 let connected=""").replace("else if((t&&!attached)","else if((t&&t!=='input'&&!attached)")
s=s.replace("if(amps){\n $('power')","""if(amps){
 $('loop').innerHTML=circuit(connected&&linked&&attached&&powerOn&&drive,I*d)
 $('power')""")
s=s.replace("if(device===2)scope(valid,voltage,lo,hi,d)","""if(device===2){
 if(s.r==='TP604'&&drive&&valid)$('setup').insertAdjacentHTML('beforeend','<button class="full" onclick="rc=!rc;freeze=\'\';update()">TP604 · '+(rc?'Revenir':'Xem đáp ứng 100 ms')+'</button>'.replace('Revenir','Xem DC ổn định'))
 if(rc&&valid&&powerOn&&drive&&s.r==='TP604')rcView(voltage)
 else scope(valid,voltage,lo,hi,d)
 }""".replace("freeze='';update()", "clearRead();update()"))
s=s.replace("if(amps&&powerOn)return","if(amps&&powerOn)return")
s=s.replace("if(i===2&&(!s.scale||amps)){go(14);return}","if(i===2&&(!s.scale||amps)){demo('pwm');return}")
s=s.replace("let theta=0","let theta=0").replace("if(!s.scale){mult=v;zero=false}","if(!s.scale){mult=v;zero=false;probes=['','']}")
s=s.replace("let needle=$('needle');","let needle=$('needle');needle.removeAttribute('transform');")
s=s.replace("duration:340","duration:240")
s=s.replace("if(!device&&!zero)","if(!device&&!zero)").replace("if(!connected)msg=", "if(!m&&!device&&!zero)msg='Chập hai que rồi chỉnh 0 Ω bằng nút dưới mặt đồng hồ.';else if(!connected)msg=")
s=s.replace("if(device===0)analog(n,m,out)","if(device===0)analog(n,m,out)")
p.write_text(s)
