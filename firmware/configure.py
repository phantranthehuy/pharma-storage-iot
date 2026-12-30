"""Create a private build profile. No network calls."""
import getpass,json,re,os
from pathlib import Path
from urllib.parse import urlsplit
os.chdir(Path(__file__).resolve().parent)
path=Path("main/local.hpp")
if path.exists():raise SystemExit("Đã có main/local.hpp. Sửa file này hoặc đổi tên bản cũ trước.")
data={}
def yes(label):return input(label+" [y/N] ").strip().lower()=="y"
def check(ok):
 if not ok:raise SystemExit("Giá trị không hợp lệ. Chưa ghi file.")
for i in "12":
 ssid=input("Tên Wi-Fi "+i+" (Enter để bỏ qua) ")
 password=getpass.getpass("Mật khẩu Wi-Fi ") if ssid else ""
 check(len(ssid.encode())<=31 and (not ssid or 8<=len(password.encode())<=63))
 data["WIFI"+i]=ssid
 data["PASS"+i]=password
url=input("HTTPS URL kết thúc /ingest (Enter nếu dùng tại chỗ) ").strip()
secret=getpass.getpass("DEVICE_KEY (không dùng ADMIN_KEY) ") if url else ""
check(not url or (urlsplit(url).scheme=="https" and urlsplit(url).hostname and url.endswith("/ingest") and re.fullmatch("[A-Za-z0-9_-]{32,128}",secret)))
data.update(CLOUD_URL=url,DEVICE_KEY=secret)
apn=input("APN của SIM (Enter nếu không dùng PPP) ").strip()
check(re.fullmatch("[a-zA-Z0-9.-]{0,60}",apn))
sms=yes("Bật SMS cảnh báo có thể tính phí?")
call=yes("Gọi khi HIGH hoặc lỗi bơm, có thể tính phí?")
phone=getpass.getpass("Số được phép nhận thông báo ") if sms or call else ""
check(not(sms or call) or re.fullmatch(r'\+?[0-9]{9,15}',phone))
data.update(APN=apn,PHONE=phone,SMS_ENABLED=sms,CALL_ENABLED=call,MODEM_BOOT=yes("Đã xác nhận 6 V, anten và dây. Bật nguồn LTE khi khởi động?"),FIELD_MODE=yes("Bản vận hành bơm thật, tắt chế độ thử tải?"))
with os.fdopen(os.open(path,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600),"w") as f:
 print("#pragma once",file=f)
 for k,v in data.items():print("#define",k,json.dumps(v,ensure_ascii=False),file=f)
print("Đã tạo main/local.hpp. Chạy bash build.sh. Không chia sẻ file cấu hình và binary đã cá nhân hóa.")
