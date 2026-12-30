"""Send synthetic records only to the dedicated acceptance database."""
import json,subprocess,sys,time,datetime
from pathlib import Path
root=Path(__file__).resolve().parents[1]
key=dict(l.split('=',1) for l in (root/'.private/lightsail.env').read_text().splitlines())
tunnel='--tunnel' in sys.argv
print(datetime.datetime.now().isoformat(),'PC synthetic' if '--write-lab' in sys.argv else 'read only','SSH+TLS' if tunnel else 'public HTTPS',flush=True)
def req(path,k=None,obj=None,status=200):
 cmd=['curl','-sS','--max-time','12','-K','-','-w','\n%{response_code} %{ssl_verify_result}']
 if tunnel:cmd+=['--connect-to','example.invalid:443:127.0.0.1:18443']
 if obj is not None:cmd+=['--json',json.dumps(obj)]
 cmd+=['https://example.invalid'+path]
 hdr='header = "X-Key: '+key[k]+'"\n' if k else ''
 r=subprocess.run(cmd,input=hdr,text=True,capture_output=True)
 if r.returncode:raise SystemExit(r.stderr)
 body,code=r.stdout.rsplit('\n',1)
 print('GET' if obj is None else 'POST',path,k or 'no-key',code,flush=True)
 assert code==str(status)+' 0'
 return json.loads(body) if path!='/' else body
admin,device='ADMIN_KEY','DEVICE_KEY'
assert 'loginForm' in req('/')
req('/api/state',status=401);req('/api/state',device,status=401)
req('/ingest',admin,{},401)
if '--write-lab' in sys.argv:
 db=subprocess.check_output(['ssh','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-i',str(Path.home()/'.ssh/datn-server.pem'),'ubuntu@example.invalid',
 "sudo sh -c 'tr \"\\000\" \"\\n\" < /proc/$(systemctl show r12 -p MainPID --value)/environ | grep ^DB='"],text=True).strip()
 if db!='DB=/var/lib/r12/acceptance1812.sqlite':raise SystemExit('Refusing synthetic upload outside acceptance DB')
 req('/ingest',device,{},400)
 boot=int(time.time())
 for i,(l,mv) in enumerate([(1,[585,558,1781]),(2,[585,1778,1781]),(-1,[585,3050,1781])],1):
  a=dict(boot=boot,seq=i,lab=1,up=i*10,valid=1,t=25+i/10,h=60+i,level=l,ma=0,duty=0,alarm=10 if l<0 else 0,lock=int(l<0),mv=mv+[0,3045],wet=[0,0,0],harness=1,wifi=0,ppp=0,lte=0,radio=0,cloud=0,low=15,high=30,rhLow=30,rhHigh=70,heap=0,csq=-1,rssi=0)
  assert req('/ingest',device,a)=={'cmd':None}
  time.sleep(1)
 assert req('/ingest',device,a)['duplicate']
s=req('/api/state',admin);rows=req('/api/export',admin)
print('rows',len(rows),'last', {k:s.get(k) for k in ['boot','seq','lab','t','h','level','alarm','duty','lock']})
if '--write-lab' in sys.argv:
 assert all(s[k]==v for k,v in a.items()) and rows[-1][1:7]==[25.3,63,-1,0,10,0]
 print('validated latest record, export and duplicate handling')
