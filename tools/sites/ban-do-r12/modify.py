from pathlib import Path
p=Path('lab.html')
s=p.read_text().replace('230px minmax(380px,1fr) 345px','214px minmax(360px,1fr) minmax(405px,34%)').replace('1060px','1110px').replace('1fr 330px','1fr 390px').replace('740px','810px')
s=s.replace('</style>','''
#meter{background:#252d33;padding:9px;border:2px solid #48545c;box-shadow:inset 0 1px 2px #fff5,0 4px 8px #1232}
#meter svg{max-height:none;background:none}#meter .row{margin-top:4px}#meter button,#meter select{font-size:12px;padding:7px;background:#394651;border:1px solid #63707a;color:white}#meter .on{color:#014d41!important}
#tabs{display:flex;gap:4px;padding:4px;border-radius:12px;background:#eaf0f4;margin-bottom:10px}#tabs button{flex:1;padding:8px 4px;background:transparent;border:none;font-size:13px}#tabs .on{background:white!important;box-shadow:0 1px 5px #1232}
#reading{font-size:19px}#setup{margin:7px 0;padding:7px}#hint{font-size:13px;padding:8px;background:#fff4da;color:#68450c;border-radius:7px;margin-top:8px}
#lcd{padding:13px;border:5px solid #12191a;background:#d2e2cf;color:#15281c;font: bold clamp(30px,3vw,44px) monospace;text-align:right;border-radius:9px}#lcd div{font-size:12px;letter-spacing:1px;text-align:left}
#meter .keys{display:flex;gap:5px;flex-wrap:wrap;margin-top:9px}#meter .keys button{flex:auto}#meter small{color:#ccdae4}#meter .scope{background:#0b1925}#meter .scope text{font-family:monospace}#meter .knob{cursor:pointer}
#meter .knob:hover text{fill:#ffce56}#meter .knob:hover circle{fill:#74632c}
#tools{font-size:12px;color:#c7d5df}#tools p{margin:6px 0}#tools b{color:#ffce56}
@media(min-width:1111px){section,nav{position:sticky;top:10px}main{padding-top:13px;gap:12px}aside{padding:12px}#stage{height:clamp(400px,56vh,710px)}}
@media(max-width:810px){#meter{padding:6px}#tabs{position:sticky;top:0}aside{padding:11px}}
</style>''')
s=s.replace('<aside>','''<aside><div id="tabs"><button onclick="mode(0)">VOM kim</button><button onclick="mode(1)">Đồng hồ số</button><button onclick="mode(2)">Oscilloscope</button></div>''')
s=s.replace('<div id="meter">','<div id="hint"></div><div id="meter"><div id="instrument"></div><div id="tools"></div>').replace('<svg viewBox="0 0 300 131" id="face"></svg>','').replace('<small style="color:#c8dbe7">KIM MÔ PHỎNG','<small id="caption" style="color:#c8dbe7">KIM MÔ PHỎNG')
s=s.replace('Đồng hồ ví dụ có độ nhạy 20 kΩ/V theo <a href="https://overseas.sanwa-meter.co.jp/products/analog_multitester/yx360trf.html" target="_blank">Sanwa YX360TRF</a>.','Mặt DEPEE DE-360TRᴇ dựng theo ảnh, giản lược các thang không dùng. Mô hình DC giả định 20 kΩ/V như nhãn hộp.').replace('Sai số ±3%','Ví dụ, sai số ±3%')
s=s.replace('</dialog>','''<p><b>Đo dòng</b> · Chỉ thực hành trên điện trở giả tải. Tắt nguồn, tháo jumper JP601, cắm đúng cổng đo dòng có cầu chì và chọn thang đủ lớn trước khi mắc nối tiếp. Trên VOM kim dùng COM và + theo nhãn máy. Không dùng thang 250 mA cho bơm thật. Tắt nguồn trước khi tháo đồng hồ, chuyển que về VΩ và lắp lại jumper khi cần.</p>
<p><b>Scope</b> · Dùng đầu dò ×10 và cài đúng hệ số. Kẹp mass chung GND. Khi đo qua tải, hai kênh cùng thang, dùng CH1 − CH2. Dạng sóng ổn định lý tưởng, tần số PWM tùy chọn và ripple minh họa. Không suy ra đỉnh thực từ mô hình.</p>
<p>Đọc thêm · <a target="_blank" href="https://tcnthhn.edu.vn/wp-content/uploads/GIAO-TRINH-DO-LUONG-CAM-BIENMOI-NHAT-OI.pdf#page=49">Đọc DE-360TRE</a> · <a target="_blank" href="https://assets.fluke.com/manuals/106_____umeng0100.pdf#page=18">Mắc nối tiếp</a> · <a target="_blank" href="https://www.tek.com/en/support/faqs/how-can-i-make-differential-measurement-passive-probes">Đo vi sai Tektronix</a></p></dialog>''')
s=s.replace('let index,s,','''add('06 · Thực hành VOM','Dòng tải JP601','JP601.1','JP601.2',250,'Rút mọi nguồn. Tháo cầu nối JP601. Gắn điện trở ≥2 W ở J601, mắc VOM thay cầu nối. Chỉ dùng tải giả.','Đỏ chân 1 (+4V8), đen chân 2 (PUMP_FEED_LINK). Không mắc ngang nguồn. Tắt nguồn trước khi tháo que và trả về VΩ.','pump','J601','JP601')
add('06 · Thực hành VOM','Điện trở tải rời','B','A',0,'Tách hẳn điện trở khỏi bo. Chọn giá trị, chạm hai đầu A và B để luyện đọc thang Ω.','VOM kim cần chập hai que và chỉnh 0 Ω mỗi khi đổi thang. Đồng hồ số không cần chỉnh 0.','res')
P.A=[27,49,'Đầu trái điện trở rời'];P.B=[71,49,'Đầu phải điện trở rời']
let device=0,amps=false,bench=false,zero=false,mult=1,held='',func='',freq=1000,div=1,time=200,ac=false,freeze='',edge=1,minVal,maxVal
let index,s,''')
s=s.replace('index=i;s=steps[i];',"""index=i;s=steps[i];amps=s.r==='JP601.1';bench=s.type==='res';if(!s.scale&&device===2||amps&&device===2)device=0
 zero=false;mult=1;func='';clearRead();ac=false;div=s.scale===50?5:s.scale===2.5?.1:1;time=200
 $('range').innerHTML=(amps?[[250,'DCmA 250'],[25,'DCmA 25'],[2.5,'DCmA 2,5']]:!s.scale?[[0,'Ω · điện trở']]:[50,10,2.5,.5,250].map(q=>[q,'DCV '+q+' V'])).map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')
 board.style.backgroundImage=bench?'none':'';board.style.backgroundColor=bench?'#183346':''
 """).replace("s.scale?50:0","amps?250:s.scale?50:0")
s=s.replace("if(k.startsWith('JP')&&!powerOn)","if(k.startsWith('JP')&&!powerOn)").replace("else if(k.startsWith('JP')&&s.jp","else if(amps&&k.includes('.')||bench)touch(k);else if(k.startsWith('JP')&&s.jp")
s=s.replace("let html='',boxes=[]","""let html=bench?'<svg width="100%" height="100%" viewBox="0 0 98 98"><text x="49" y="32" text-anchor="middle" font-size="3" fill="white">ĐIỆN TRỞ RỜI · '+load+' Ω</text><path d="M27 49H71" stroke="#cfdce6" stroke-width=".8"/><rect x="37" y="45" width="24" height="8" rx="2" fill="#f9edd2"/><text x="49" y="50" font-size="3" text-anchor="middle">'+load+' Ω</text></svg>':'',boxes=[]""")
s=s.replace("s.conn,...(index", "s.conn,...(index").replace(":[s.jp]),...(showAll?",":[amps?'':s.jp]),...(showAll&&!bench?")
s=s.replace("if(!k)for(let","if(!k&&!bench)for(let").replace("if(m<d&&!id.includes('.'))","if(m<d&&!id.includes('.')&&id.length>1)")
s=s.replace("function place(){","function place(){if(amps&&powerOn)return;").replace("function touch(k){","function touch(k){if(amps&&powerOn)return;")
s=s.replace("if(t==='ohm')html=", """if(bench)html='<select onchange="load=+this.value;clearRead();update()">'+[24,47,2200,12200].map(v=>'<option '+(load===v?'selected':'')+' value="'+v+'">'+v+' Ω</option>').join('')+'</select>'
 else if(t==='ohm')html=""")
s=s.replace("s.jp+' · '+(linked?'Đóng':'Mở')","s.jp+' · '+(amps?(linked?'Đã tháo':'Tháo cầu'):(linked?'Đóng':'Mở'))")
s=s.replace("$('wire').innerHTML=''","$('wire').innerHTML=''").replace("+' · '+s.conn", "+' · '+s.conn")
s=s.replace("function changeRange(){","function changeRange(){clearRead();")
s=s[:s.index('function meter(')]+'__INSTRUMENTS__\n'+s[s.index('function save()'):]
s=s.replace("a.scale?'DCV '+a.scale", "a.r==='JP601.1'?'DCmA 250':a.scale?'DCV '+a.scale")
p.write_text(s)
