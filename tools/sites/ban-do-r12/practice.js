let learning=false,fault=false,issue=false,original,historyLab=[],hasRead=false
function captureLab(){
 return {device,zero,mult,held,func,freq,div,time,ac,freeze,edge,minVal,maxVal,extras,rc,probes:[...probes],which,powerOn,attached,linked,drive,load,showAll,range:$('range').value,hasRead}
}
function restoreLab(state){
 ;({device,zero,mult,held,func,freq,div,time,ac,freeze,edge,minVal,maxVal,extras,rc,probes,which,powerOn,attached,linked,drive,load,showAll,hasRead}=state)
 probes=[...state.probes];$('range').value=state.range;update()
}
function diagnosis(){
 let common='Ngắt 15 V, rút USB và mọi nguồn ngoài. Kiểm tra hết áp trước khi chạm dây. '
 let map={
 TP101:'Kiểm tra cực J101, JP101 chân 1–2, F101 và chiều D102.',
 TP103:'Xác nhận TP101 trước. Kiểm tra JP102, mối hàn U101 và L101.',
 TP107:'Kiểm tra TP101 trước, rồi JP103, U104 và L104. Giữ bơm rời.',
 TP105:'Kiểm tra TP107 trước, rồi JP104, U103 và L103.',
 TP607:'Kiểm tra TP107, JP601, F601 và R610.',
 TP602:'Kiểm tra nguồn 3,3 V, firmware thử PWM, R601 và GND.',
 TP601:'Kiểm tra điện trở tải, TP607 và tín hiệu điều khiển TP602.',
 'J601.1':'Kiểm tra cả hai mass tại TP608, đặt cùng thang và chọn CH1 trừ CH2.',
 'JP601.1':'Kiểm tra cầu chì đồng hồ, cổng, thang dòng, cầu JP601 đã tháo, tải J601 và F601. Không nối ampe kế ngang nguồn.',
 TP603:'Kiểm tra tải, PWM, R610 và U603. Đối chiếu offset khi PWM 0%.',
 TP604:'So TP603 với TP604 sau khi ổn định. Kiểm tra R613, C610 và trở vào máy đo.',
 TP401:'Kiểm tra TP103, F401, JP401, anten, carrier và tín hiệu bật GPIO12.',
 'J602.1':'Kiểm tra JP602, cực còi ở chân 1 và 3, GPIO11 và Q604.',
 'J501.1':'Kiểm tra TP105 và chiều đầu nối J501 trước khi gắn SHT30.',
 'J801.11':'Kiểm tra TP105, Q301, Q302 và R306/R307. Xác nhận lại bằng đồng hồ số trở vào cao.'
 }
 if(bench)return 'Giữ điện trở tách khỏi mạch. Kiểm tra hệ số nhân, chỉnh lại 0 Ω và thử tiếp xúc hai đầu.'
 if(s.type==='ohm')return common+'Nếu vẫn gần 0 Ω sau khi tụ ổn định, giữ nguồn tắt. Tháo tải, soi cầu hàn và tụ trên '+s.r+', kiểm tra lại bằng Ω. Đừng kết luận chỉ từ tiếng bíp.'
 return common+(s.type==='float'?'Kiểm tra điện trở mẫu khi rời mạch, chân 1–2 của '+s.conn+' và đúng chân '+s.r+'.':s.type==='input'?'Tháo tải ngoài, đối chiếu dòng nền. Nếu kẹt giới hạn dòng hoặc nóng nhanh, giữ nguồn tắt.':map[s.r])+' Chỉ thử lại sau khi xử lý nguyên nhân.'
}
function problem(){
 issue=true;powerOn=attached=false;drive=0;update();tourRender()
}
function practice(isFault=false,restart=false){
 if(!restart){
 beforeTour={scroll:scrollY,x,y,z,notice:$('notice').textContent}
 original=captureLab()
 $('tip').hidden=true;document.documentElement.classList.add('touring')
 $('walk').classList.add('learning')
 }
 learning=true;fault=isFault&&s.type==='ohm';issue=hasRead=false
 tour=[];tourAt=0;historyLab=[];device=0;freq=1000;edge=1;go(index)
 const add=(selector,title,body,action,label,check=false)=>tour.push({selector,title,body,action,label,check})
 const click=(sel,title,body,label)=>add(sel,title,body,()=>document.querySelector(sel).click(),label)
 const read=(title,body,target='#live')=>{
 const analog=target==='#live'&&!digital&&!scope
 const hint=analog&&!bench&&!amps?(s.scale===50?'Đọc hàng 0–50. ':'Đọc hàng 0–10. '):''
 add(analog?'#instrument svg rect:first-of-type':target,title,hint+body,()=>{if(ok)hasRead=true},'Đã xem',true)
 }
 const pump=s.type==='pump',float=s.type==='float',usb=s.type==='usb',input=s.type==='input',ohm=s.type==='ohm'
 const scope=['TP602','TP601','J601.1','TP603'].includes(s.r),diff=s.r==='J601.1'
 const digital=ohm||float||usb||s.r==='TP604'||(index>=4&&index<=7)||input||s.r==='TP401'
 const setup='#setup .group:first-child button:nth-of-type(',out='#setup .switch + .group button:nth-of-type('
 const on=()=>click('#power','Cấp 15 V','Chỉ bật sau khi kiểm tra cực nguồn. Dùng nguồn bàn giới hạn dòng. Ngắt ngay nếu bo nóng nhanh hoặc nguồn kẹt giới hạn dòng.','Bật 15 V')
 const off=()=>click('#power','Ngắt nguồn trước khi đổi dây','Tắt 15 V, ngắt mọi nguồn ngoài và chờ hết áp. Trên bo thật phải tự thực hiện các thao tác này.','Tắt 15 V')
 const connect=()=>click('#setup .switch','Gắn tại '+s.conn,pump?'Điện trở nối giữa chân 1 và 2 của J601. Không gắn bơm thật.':float?'Nối mẫu vào chân 1 và 2 của '+s.conn+'. Giữ bơm rời.':usb?'Cắm USB vào J301, chưa cấp 15 V. USB cũng là một nguồn điện.':s.type==='buzz'?'Nối còi dương chân 1, âm chân 3. Bỏ trống chân 2.':'Xác nhận carrier chịu được 6 V và đúng mức UART. Kiểm tra chiều dây, SIM và anten.','Gắn vào')
 add('#power',fault?'Chỉ luyện lỗi trên màn hình':s.name,(fault?'Không tạo chập thật. ':bench?'Đặt điện trở rời trên bàn. ':'Bắt đầu với bo mất điện, tháo USB và tải. ')+(ohm?'Dùng DCV xác nhận tụ đã xả trước khi đo Ω. '+(fault?'Đo bình thường trước, sau đó mới bật lỗi.':'Giữ Giả lập chập ở TẮT.'):bench?'Chưa nối vào J601.':'JP101–104 nối 1–2. Mở jumper tải.' )+' Chạm vùng vàng hoặc nút bên dưới để làm theo.','', 'Bắt đầu')
 if(!fault&&shopRank(index)<2)add('#mobile',shopLabels[shopRank(index)]+' · '+shopData[index][0],shopData[index][1]+(pump?' Cần firmware PWM và tải giả. Nếu thiếu, ghi chưa đo và giữ bơm rời.':ohm?' Giữ chập TẮT, chỉ dùng nút luyện lỗi trên màn hình.':' Nếu nguồn kẹt giới hạn dòng hoặc bo nóng nhanh, ngắt ngay.'))
 const kind=scope?2:digital?1:0
 click('#tabs button:nth-child('+(kind+1)+')',scope?'Chọn oscilloscope':digital?'Chọn đồng hồ số':'Chọn VOM kim',scope?'Cần xem dạng xung theo thời gian. VOM chỉ cho số trung bình. Dùng đầu dò ×10 và cài hệ số tương ứng.':ohm?'Dùng Ω để quan sát điện trở sau khi tụ ổn định. Nếu chỉ có VOM kim, kiểm tra điện áp thử Ω phù hợp trước khi dùng.':digital?'Nhờ thợ đo DC chính xác bằng máy số. VOM kim khó phân biệt sai lệch nhỏ và có thể làm tụt áp tại nút trở kháng cao.':amps?'Dùng DCmA vì cần dòng qua tải, mắc nối tiếp tại JP601. Chỉ dùng với điện trở giả tải đã biết.':bench?'Luyện đọc điện trở trên vòng Ω ngoài cùng.':'Dùng DCV vì đang đo điện áp một chiều. Đen vào COM, đỏ vào +.','Chọn máy')
 if(digital)click('#instrument .keys button:first-child',ohm?'Chọn Ω':'Chọn V DC',ohm?'Que đen COM, đỏ VΩ. Tiếng bíp lúc tụ đang nạp chưa đủ để kết luận chập.':'Đen vào COM, đỏ VΩ. Máy tự chọn thang. Không dùng cổng dòng.','Chọn chế độ')
 else if(!scope){
 click('#scaleKeys button:first-of-type',amps?'DCmA 250':bench?'Ω ×1':'DCV 50 V',amps?'Dòng tải 24 Ω dự kiến dưới 250 mA. Kiểm tra cầu chì, cổng và giới hạn máy. Không dùng thang này cho bơm thật.':bench?'Chọn ×1 để đọc trực tiếp giá trị 24 Ω.':'Bắt đầu ở thang cao hơn điện áp dự kiến. Không dùng thang dòng đo ngang nguồn.','Chọn thang')
 if(bench)click('#scaleKeys button:last-child','Chỉnh 0 Ω','Chập hai đầu que và xoay 0 Ω ADJ cho kim về 0 bên phải. Tách hai que ra.','Chỉnh 0 Ω')
 if(!amps&&s.scale===10)click('#scaleKeys button:nth-of-type(2)','Chuyển DCV 10 V','Điểm này có điện áp thiết kế dưới 10 V. Trên bo chưa xác minh, kiểm tra ở thang cao trước khi hạ thang.','Chọn 10 V')
 }
 if(pump)click(setup+'1)','Chọn tải giả 24 Ω','Dùng điện trở công suất ít nhất 2 W. Để xa vật dễ nóng chảy. Chỉ thử khi đã kiểm tra các nguồn và có firmware điều khiển PWM.','Chọn 24 Ω')
 if(float)click(setup+'2)','Thử phao ướt trước','Mẫu 2,2 kΩ mô phỏng phao ướt. Chập và hở là hai tình huống lỗi, không dùng để bắt đầu.','Chọn ướt')
 if(input)click(setup+'1)','Đo dòng nền','Đọc dòng ở màn hình nguồn bàn. VOM vẫn đo điện áp DC tại TP101, không dùng mA ở đầu nguồn.','Chỉ bo')
 if(bench)click(setup+'1)','Lấy điện trở rời','Chọn điện trở 24 Ω, tách hẳn khỏi nguồn và PCB.','Chọn 24 Ω')
 if(s.conn&&s.type&&!input&&!usb)connect()
 if(s.jp)click('#setup .switch:nth-of-type(2)',amps?'Tháo cầu JP601':'Đóng '+s.jp,amps?'Đồng hồ sẽ nối hai chân thay cho cầu nối. Không đặt ampe kế giữa nguồn và GND.':'Cầu nối đưa điện tới nhánh tải. Chỉ thao tác khi mất nguồn.','Thực hiện')
 for(let i of [0,1]){
 let k=i?s.r:s.b,name=scope?(i?'CH1':diff?'CH2':'mass'):(i?'que đỏ':'que đen')
 click(i?'#red':'#black','Chọn '+name,diff?'Cả hai kẹp mass phải nối TP608. Dùng hai kênh cùng thang. Không kẹp mass vào chân 2 J601.':'Sắp đặt '+name+' tại '+k+'. '+(amps?'Đỏ ở phía nguồn, đen ở phía tải.':''),'Chọn que')
 add('[data-k="'+k+'"]','Chạm '+k,'Chạm vòng vàng để đặt '+name+'. '+(diff?'Hai đầu tín hiệu đo hai chân tải.':'Giữ đầu que tránh chạm hai pad cạnh nhau.'),()=>touch(k),'Đặt que')
 }
 if(usb){connect();read('Chỉ cắm USB','Kỳ vọng gần 0 V khi nguồn chính tắt. Nếu cao bất thường, dừng và kiểm tra Q301 trước khi cấp 15 V.')}
 if(s.scale)on()
 if(ohm){
 read('Chờ số đọc ổn định','OL là ví dụ không thấy chập. Trên bo thật, điện trở có thể tăng dần do tụ nạp. Nếu gần 0 Ω kéo dài thì không cấp nguồn.')
 if(fault){
 click('#setup .switch','Bây giờ mới bật lỗi','Hai que đã đặt và đã có kết quả bình thường để so sánh. Chỉ tạo lỗi trong mô phỏng.','Bật lỗi')
 add('#live','Gần 0 Ω kéo dài · dừng',diagnosis())
 add('#power','Không thử cấp nguồn','Kiểm tra riêng nhánh '+s.r+'. Soi thiếc nối giữa các pad, chiều linh kiện và tụ gần đường này. Nếu chưa xác định lỗi thì giữ bo mất điện.')
 click('#setup .switch','Giả sử đã xử lý lỗi','Tắt lỗi mô phỏng và đo lại cùng hai điểm. Trên bo thật, phải tìm được nguyên nhân trước khi tiếp tục.','Tắt lỗi')
 read('Đo lại sau khi sửa','So với lần đo đầu. Nếu thực tế vẫn gần 0 Ω, dừng tại đây và kiểm tra lại.')
 }
 }else if(pump){
 add(scope?'#instrument':'#live','Kiểm tra PWM 0%',({TP607:'Đầu dương vẫn gần 4,76 V.',TP601:'Drain gần 4,76 V qua điện trở tải.', 'J601.1':'CH1 − CH2 gần 0 V khi tải tắt.',TP602:'Gate gần 0 V.'})[s.r]||'Ghi số đọc khi tải tắt để biết độ lệch ban đầu.')
 click(out+'2)','Chạy thử 50%','So sánh với lúc tắt. Mô phỏng dùng PWM 1 kHz. Tần số trên bo thật phụ thuộc firmware.','PWM 50%')
 const half={TP607:'Điện áp vẫn gần 4,75 V.',TP602:'Xung gate từ 0 đến 3,32 V. Ở 1 kHz, chu kỳ là 1 ms và thời gian mức cao là 0,5 ms.',TP601:'Khi gate cao, drain về gần 0 V. Khi gate thấp, drain lên gần 4,76 V.', 'J601.1':'Đọc đường tím CH1 − CH2. Xung lên khoảng 4,74 V, trung bình gần 2,37 V.', 'JP601.1':'Kim chỉ gần 99 trên hàng 0–250. Đây là dòng trung bình khoảng 99 mA.',TP603:'Xung dòng thô lên gần 0,40 V, trung bình gần 0,20 V.',TP604:'Chờ khoảng 0,5 giây cho bộ lọc ổn định. Kỳ vọng gần 0,20 V.'}
 read('So sánh ở 50%',half[s.r],scope?'#instrument':'#live')
 click(out+'3)','Đổi sang 100%','Chỉ thay mức điều khiển. Giữ nguyên điện trở và vị trí hai que.','PWM 100%')
 read('Kiểm tra khi bật liên tục',({TP607:'Gần 4,74 V. Dùng scope thật kiểm tra đỉnh TP607 và J601 kể cả sai số ≤5 V trước khi thay tải giả bằng bơm.',TP602:'Gate giữ ở khoảng 3,32 V. Không còn cạnh xung nên scope báo DC.',TP601:'Drain về gần 0 V khi MOSFET dẫn.', 'J601.1':'CH1 − CH2 gần 4,74 V. Không dùng kết quả mô phỏng để quyết định lắp bơm.', 'JP601.1':'Đọc hàng 0–250, gần 198 mA. Nếu kim vượt thang, tắt nguồn ngay.',TP603:'Tín hiệu khoảng 0,395 V, tương ứng gần 198 mA với hệ số 2 V/A.',TP604:'Sau khi ổn định, kỳ vọng khoảng 0,395 V. So sánh với TP603.'})[s.r],scope?'#instrument':'#live')
 click(out+'1)','Dừng tải','Trả PWM về 0% trước khi ngắt điện.','PWM 0%')
 }else if(float){
 read('Phao ướt','Kỳ vọng khoảng 0,60 V. Ghi lại để so với trạng thái khô.')
 off()
 click(setup+'3)','Đổi sang phao khô','Thay mẫu bằng 12,2 kΩ khi đã ngắt nguồn.','Chọn khô')
 connect();on();read('Phao khô','Kỳ vọng khoảng 1,82 V. Hở dây gần 3,3 V, chập đầu vào gần 0 V. Chỉ luyện lỗi sau khi hai mức bình thường đã đúng.')
 }else if(s.jp){
 click(out+'2)',s.type==='buzz'?'Bật còi':'Bật nguồn LTE',s.type==='buzz'?'Firmware điều khiển GPIO11. Khi reset, còi phải tắt.':'Firmware đặt GPIO12 lên cao sau khi đã xác minh đúng phiên bản carrier.','Bật tải')
 read('Kiểm tra tải',s.type==='buzz'?'Đo giữa chân 1 và 3 được gần 4,76 V. Nếu có áp mà không kêu, kiểm tra cực và loại còi.':'TP401 gần 6 V. Dùng scope thật đo sụt áp khi modem phát. Kiểm tra phản hồi AT/OK.')
 click(out+'1)','Tắt tải','Ngừng điều khiển trước khi ngắt nguồn.','Tắt tải')
 }else if(input){
 read('Ghi dòng nền','Đây là số tính từ công suất giả định, không phải giới hạn dòng cần cài.','#loop #lcd')
 off();click(setup+'2)','Thêm điện trở giả tải','Chọn cấu hình có thêm tải 24 Ω để so với dòng nền.','Thêm tải');on()
 read('So dòng vào','Dòng vào tăng khi thêm tải. Không so trực tiếp dòng phía 15 V với dòng tại 4,8 V.','#loop #lcd')
 }else{
 let r=rails.indexOf(s.r)
 read('Đọc và đối chiếu',bench?'Đọc vòng Ω từ phải qua trái. Với ×1, kim gần 24 tương ứng 24 Ω.':usb?'Kỳ vọng gần 3 V với đồng hồ số. VOM kim thang 10 V có thể chỉ khoảng 2,31 V vì làm tải cầu chia.':r>=0?bands[r]+' Đây là tham khảo DC. Dùng đồng hồ số để xác minh nếu kim khó đọc.':'Chân 1 so với chân 2 gần 3,3 V. Chỉ gắn SHT30 khi đã tắt điện.')
 }
 if(s.scale)off()
 if(!fault&&[5,6,7,13,16,19,21].includes(index))add('#mobile','Nhờ thợ lưu ảnh scope','Đấu đầu dò khi đã ngắt điện, rồi lặp lại phép thử. '+(index===21?'Chụp lại Vmin ngay trên carrier lúc đăng ký mạng và phát. Đối chiếu đúng dải của carrier.':index===19?'Chụp TP604 sau bước PWM, so với TP603. Ghi thời gian lên và xuống.':pump?'Nhờ thợ bắt lại lúc bật, chuyển PWM và dừng. Ghi đỉnh TP607 và hiệu hai chân J601. Chưa xác nhận đỉnh kể cả sai số ≤5 V thì chưa gắn bơm.':'Đầu dò ×10, mass ngắn tại GND. Bắt '+s.r+' khi khởi động ở DC, ghi Min/Max. Sau đó đo ripple Vpp khi ổn định. Ghi thang thời gian và chụp màn hình.'))
 if(usb)click('#setup .switch','Rút USB','Rút cáp để loại bỏ cả nguồn USB.','Rút USB')
 click('#lift','Nhấc que',amps?'Sau khi tắt điện, tháo đồng hồ, trả về thang V và lắp lại cầu JP601 khi cần.':'Kết thúc lần đo. Lưu số trên bo thật riêng, không chép giá trị mô phỏng vào báo cáo.','Nhấc que')
 if(fromShop)add('#mobile','Ghi kết quả thực tế','Quay về phiếu và ghi số đo của thợ. Nếu chưa đủ điều kiện thử, giữ trạng thái Chưa đo.',null,'Về phiếu')
 else add('#mobile',fault?'Đã luyện xong tình huống lỗi':'Hoàn thành · '+s.name,fault?'Khi đo bình thường, để Giả lập chập ở TẮT. Bài luyện lỗi không đánh dấu hoàn thành đo thường.':'Dấu ✓ chỉ ghi nhận bài mô phỏng. '+(index<steps.length-1?'Bài sau · '+steps[index+1].name:'Bạn đã tới bài cuối. Có thể xem lại các bài chưa có dấu ✓.'),null,fault||index===steps.length-1?'Xong':'Bài sau →')
 if(!restart)$('walk').showModal()
 tourRender()
}
function practiceMove(d){
 if(issue){if(d>0)practice(fault,true);return}
 if(d<0){
 if(tourAt){tourAt--;restoreLab(historyLab[tourAt]);tourRender()}
 return
 }
 if(tourAt===tour.length-1){
 let returning=fromShop,follow=!fromShop&&!fault&&hasRead&&index<steps.length-1
 if(!fault&&hasRead){finished[index]=true;persist()}
 tourEnd()
 if(follow){go(index+1);practice()}
 else if(!fault&&!returning)go(index)
 return
 }
 historyLab[tourAt]=captureLab()
 let step=tour[tourAt]
 if(step.action)step.action()
 tourAt++;tourRender()
}
