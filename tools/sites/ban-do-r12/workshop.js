const shopLabels=['Đo trước','Ưu tiên máy','Khi đủ đồ','Để sau']
const shopGroups=[
 ['1 · Rút mọi nguồn và USB',[0,1,2,3],'Nhờ thợ soi cầu thiếc, chiều tụ, diode, Q301, jack và cầu chì. Tháo tải, xác nhận hết áp bằng DCV. Giữ giả lập chập TẮT. Đo Ω từng điểm so với TP102.'],
 ['2 · Nguồn bàn và đồng hồ số',[4,23,5,6,7],'JP101–104 nối 1–2. Mở JP401–403, JP601, JP602. Chưa gắn USB, LTE, bơm hoặc còi. Cấp J101 tâm dương 15 V có giới hạn dòng. Giữ que đen tại TP102. Ghi cả dòng nền khi đo TP101.'],
 ['3 · Chụp xung trước khi rời tiệm',[8,13,14,15,16,18,19],'Sau khi nguồn ổn định, thử USB riêng rồi rút cáp. Phần bơm cần firmware thử. Tắt điện, gắn một tải 24 Ω ≥2 W tại J601, đóng JP601. Dùng lại tải cho cả nhóm, PWM 0 → 50 → 100 → 0%. Chụp min, max, Vpp và trục thời gian.'],
 ['4 · Khi mang đủ phụ kiện',[21,10,11,12,17],'Chỉ thử LTE nếu đã xác minh đúng carrier. Đo phao bằng máy số nếu còn thời gian. Đo dòng trực tiếp cần đổi cách đấu, làm riêng sau khi ngắt nguồn.'],
 ['5 · Có thể để sau',[9,20,22],'Có thể dùng VOM kim để kiểm tra cơ bản. Đo Ω khi linh kiện đã tách nguồn. Còi cần firmware điều khiển.']
]
const shopData=[
 ...['VIN_PROT','6 V','4,8 V','3,3 V'].map((rail,i)=>['Ω · '+rail,'Chờ tụ nạp. Không có giá trị Ω cố định.','Gần 0 Ω kéo dài → giữ bo mất điện. Nhờ soi cầu thiếc, tụ và '+['D101, D102, J101','U101, L101','U104, L104','U103, L103, U201'][i]+'. Đo lại sau sửa.']),
 ['DCV · đầu vào','J101 khoảng 15 V. TP101 thấp hơn do đường bảo vệ.','Mất áp hoặc sụt nhiều → ngắt điện. Kiểm cực jack, JP101, F101 và chiều D102.'],
 ['DCV · 6 V','5,978 V · tham khảo 5,724–6,240 V. Chụp đỉnh khởi động.','Ngoài dải → chưa cắm LTE. Kiểm TP101, JP102, U101, L101 và R103–105.'],
 ['DCV · 4,8 V','4,764 V · tham khảo 4,563–4,970 V. Chụp đỉnh và ripple.','Lệch áp → ngắt điện, giữ bơm rời. Kiểm JP103, U104, L104 và R108–109 trước khi xét nguồn 3,3 V.'],
 ['DCV · 3,3 V','3,318 V · tham khảo 3,199–3,440 V. D202 sáng. Chụp sụt lúc khởi động.','Lệch áp hoặc reset → ngắt tải, kiểm TP107 trước, rồi JP104, U103, L103, R106–107.'],
 ['DMM · USB','Chỉ USB → J801.11 và TP105 gần 0 V. Thêm nguồn chính → J801.11 gần 3 V với USB 5 V.','Nếu TP105 có áp bất thường khi chỉ cắm USB, rút cáp. Soi chiều và mã Q301, Q302, R306–307.'],
 ['DCV · SHT30','J501.1 so với chân 2 gần 3,3 V.','Chưa gắn cảm biến. Kiểm TP105 và chiều đầu nối.'],
 ...['LOW','MID','HIGH'].map((k,i)=>['DMM · '+k,'J'+(502+i)+' · 2,2 kΩ ≈ 0,60 V. 12,2 kΩ ≈ 1,82 V.','Sai mức → kiểm điện trở khi rời mạch, chân '+(3+i)+' của J801 và R'+(503+i*2)+'/R'+(504+i*2)+'.']),
 ['Scope · TP607','So với TP608, gần 4,76 V. Ghi đỉnh lúc bật và nhả tải.','Nếu đỉnh cộng sai số vượt 5,00 V hoặc chưa đo được, giữ bơm rời. Mất áp → kiểm JP601, F601, R610.'],
 ['Scope · gate','TP602 so với TP608. Xung khoảng 0–3,3 V ở 50%. Ghi Hz và duty.','Không có xung → xác nhận firmware phát PWM, kiểm TP105, R601 và mass trước khi nghi Q601.'],
 ['Scope · drain','TP601 đảo mức so với gate, khoảng 4,76 V khi tắt và gần 0 V khi bật.','Mức không đổi → kiểm tải J601, TP607, TP602 và mối hàn Q601.'],
 ['Scope · J601','CH1 chân 1, CH2 chân 2. Hai mass tại TP608. Cùng thang, lấy CH1 − CH2. Ghi đỉnh khi chuyển tải.','Không kẹp mass vào chân 2. Nếu đỉnh TP607 hoặc J601 cộng sai số vượt 5,00 V hay chưa xác minh, không lắp bơm.'],
 ['DCmA · nối tiếp','Chỉ tải giả. Ngắt điện, tháo JP601. Đỏ chân 1, đen chân 2. Khoảng 198 mA tại 24 Ω, PWM 100%.','Quá thang → tắt ngay. Kiểm cầu chì, cổng dòng, cách mắc nối tiếp. Không dùng thang 250 mA cho bơm thật.'],
 ['Scope · dòng thô','TP603 so với TP608. Ghi offset ở 0%, khoảng 0,40 V khi bật 100% với tải 24 Ω.','Nếu không đổi theo PWM, kiểm TP602, TP607, R610 và U603.'],
 ['DMM + scope · lọc','TP604 khoảng 0,20 V ở 50%, 0,40 V ở 100%. Ghi đáp ứng sau bước tải, τ dự kiến 100 ms.','Đợi khoảng 0,5 s rồi so TP603. Nếu vẫn lệch, kiểm R613 và C610. VOM kim có thể làm giảm số đọc.'],
 ['DCV · còi','Đo J602 chân 1 và 3. Khi bật gần 4,76 V.','Có áp mà im → kiểm cực và loại còi. Mất áp → kiểm JP602, GPIO11, Q604.'],
 ['Scope · LTE','Chỉ khi carrier hỗ trợ 6 V, đã gắn anten và SIM. TP401 gần 6 V khi bật. Chụp Vmin tại carrier khi phát.','Reset hoặc VCC ngoài dải carrier → ngắt điện, kiểm TP103, F401, JP401, Q401, dây và đầu cắm.'],
 ['Ω · tải rời','Tách điện trở. Chọn ×1, chỉnh 0 Ω. Đọc khoảng 24 Ω.','Kiểm hệ số nhân, tiếp xúc que và trị số in trên thân.'],
 ['Nguồn bàn · dòng nền','Đọc mA trên nguồn ngay khi cấp bo chưa tải. Ghi số thật, không dùng ví dụ mô phỏng làm ngưỡng.','Kẹt giới hạn dòng, nóng nhanh hoặc có mùi → ngắt ngay. Không tăng dòng để ép chạy. Quay lại rà chập.']
]
const shopRank=i=>i<8||i===23?0:[8,13,14,15,16,18,19].includes(i)?1:[9,20,22].includes(i)?3:2
let realStatus={},fromShop=false
try{realStatus=JSON.parse(localStorage.r12Measured||'{}')}catch{}
function realCount(){
 const n=steps.filter((a,i)=>realStatus[i]==='Đã đo').length, bad=steps.filter((a,i)=>realStatus[i]==='Cần kiểm tra')
 $('recordCount').textContent=n+' / 24 đã đo'+(bad.length?' · '+bad.length+' cần kiểm tra':'')
 $('shopStop').hidden=!bad.length
}
function record(i,v){
 realStatus[i]=v
 try{localStorage.r12Measured=JSON.stringify(realStatus)}catch{}
 $('result'+i).dataset.warn=v==='Cần kiểm tra'
 realCount()
}
function jumpShop(group){
 const box=$('shop'),target=document.querySelectorAll('#tasks h3')[group]
 box.scrollTop+=target.getBoundingClientRect().top-$('shopTop').getBoundingClientRect().bottom-6
}
function showShop(focusIndex){
 const box=$('shop')
 $('tasks').innerHTML=shopGroups.map(([title,ids,desc])=>'<h3>'+title+'</h3><p>'+desc+'</p>'+ids.map(i=>{
 const [tool,goal,fail]=shopData[i],a=steps[i]
 return '<article id="task'+i+'"><div class="row"><b class="rank'+shopRank(i)+'">'+(i+1)+' · '+a.r+'</b><strong>'+tool+'</strong><i></i><button class="mini" onclick="shopPractice('+i+')">Chỉ cách đo</button></div><div>'+goal+'</div><div class="risk">'+fail+'</div><div class="row"><select id="result'+i+'" aria-label="Tình trạng '+a.r+'" onchange="record('+i+',this.value)"><option>Chưa đo</option><option>Đã đo</option><option>Cần kiểm tra</option></select><input id="actual'+i+'" aria-label="Ghi kết quả '+a.r+'" placeholder="Số thật, đơn vị, tên ảnh…" oninput="notes['+i+']=this.value;if(index==='+i+')$(\'note\').value=this.value;persist()"></div></article>'
 }).join('')).join('')
 steps.forEach((a,i)=>{$('actual'+i).value=notes[i]||'';$('result'+i).value=realStatus[i]||'Chưa đo';$('result'+i).dataset.warn=realStatus[i]==='Cần kiểm tra'})
 realCount();box.showModal()
 if(Number.isInteger(focusIndex))box.scrollTop+=$('task'+focusIndex).getBoundingClientRect().top-$('shopTop').getBoundingClientRect().bottom-8
 else box.scrollTop=0
}
function shopPractice(i){
 $('shop').close();go(i);fromShop=true;practice()
}
