#!/bin/bash
set -e
python3 - <<'PY'
import getpass,subprocess,re,pathlib
with open('/dev/tty') as tty:
 print('Địa chỉ Gmail gửi cảnh báo:',flush=True)
 account=tty.readline().strip()
assert re.fullmatch(r'[a-zA-Z0-9._+-]+@gmail\.com',account)
secret=getpass.getpass('Mật khẩu ứng dụng Gmail (ẩn): ').replace(' ','')
assert re.fullmatch(r'[a-zA-Z0-9]{16}',secret)
remote="""import sys,smtplib,ssl,pathlib,os,subprocess
account,password=sys.stdin.read().splitlines()
try:
 with smtplib.SMTP_SSL('smtp.gmail.com',465,timeout=12,context=ssl.create_default_context()) as s:s.login(account,password)
except Exception:sys.exit('Không xác thực được Gmail. Chưa lưu.')
p=pathlib.Path('/etc/r12.env')
lines=[x for x in p.read_text().splitlines() if not x.startswith(('GMAIL_USER=','GMAIL_APP_PASSWORD='))]
os.umask(0o077)
tmp=p.with_suffix('.gmail.tmp')
with tmp.open('x') as f:f.write('\\n'.join(lines+['GMAIL_USER='+account,'GMAIL_APP_PASSWORD='+password])+'\\n')
os.replace(tmp,p)
subprocess.run(['systemctl','restart','r12'],check=True)
print('Đã xác thực. Mở Cài đặt trên AWS để chọn email nhận và bật gửi.')
"""
import shlex
subprocess.run(['ssh','-o','StrictHostKeyChecking=yes','-i',str(pathlib.Path.home()/'.ssh/datn-server.pem'),'ubuntu@example.invalid','sudo python3 -c '+shlex.quote(remote)],input=account+'\n'+secret+'\n',text=True,check=True)
PY
