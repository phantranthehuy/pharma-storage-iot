export function alarmMessage(a,s={}){
 const n=Number(s.lock), x=n===2?s.maxMA:n===4?s.minMA:s.fw>=10?s.runSec:Math.min(s.runSec,s.limit)
 const value=Number.isInteger(x)&&x>0?' '+x+(n===3?' giây':' mA'):''
 const reason=[
 'Không đọc được dòng điện của bơm. Kiểm tra mạch đo dòng.',
 'Bơm đã dừng và khóa do tín hiệu hoặc cấu hình không hợp lệ. Kiểm tra phao, cảm biến và mạch đo dòng.',
 'Bơm đã dừng và khóa do dòng điện vượt ngưỡng'+value+'. Kiểm tra kẹt bơm và dây dẫn trước khi mở khóa.',
 'Bơm đã dừng và khóa do hết thời gian chạy'+value+'. Kiểm tra mực nước, ống xả và phao.',
 'Bơm đã dừng và khóa do dòng điện dưới ngưỡng'+value+'. Kiểm tra nguồn, dây bơm và mực nước.'
 ][n]||'Có lỗi bơm. Chưa có dữ liệu xác định nguyên nhân.'
 return [[64,'Bơm đã chạy '+(Number.isInteger(s.limit)?s.limit+' giây':'đến ngưỡng cảnh báo')+' và vẫn đang chạy. Kiểm tra lượng nước vào, ống xả và phao.'],[8,reason],[1,'Lỗi cảm biến nhiệt độ và độ ẩm SHT30'],[2,'Lỗi phao hoặc sai thứ tự phao'],[4,'Nước đã tới phao cao nhất'],[16,'Nhiệt độ ngoài ngưỡng'],[32,'Độ ẩm ngoài ngưỡng']].filter(([bit])=>a&bit).map(([,text])=>text).join(' · ')
}
