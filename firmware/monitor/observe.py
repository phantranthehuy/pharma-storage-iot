"""Collect read-only status once per device minute. No control commands."""
import time,json
from pathlib import Path
source=Path('evidence/serial.log')
request=Path('.private/request')
def tail():
 with source.open('rb') as f:
  f.seek(max(0,source.stat().st_size-12000))
  return f.read().decode('utf8','replace').splitlines()
def latest():
 rows=[r.split() for r in tail() if ' SAMPLE ' in r and len(r.split())==15]
 if not rows or time.time()-source.stat().st_mtime>45:raise RuntimeError("No recent samples")
 return int(rows[-1][2])
before=0
with Path('evidence/minutes.jsonl').open('a',buffering=1) as out:
 while True:
  now=latest()
  if now<before:raise RuntimeError('device restarted')
  before=now
  k=now//60000
  if now%60000>=2000 and k>0:
   if not request.exists():request.write_text('I')
   time.sleep(2)
   states=[r.split(' STATE ',1)[1] for r in tail() if ' STATE ' in r and r.endswith('}')]
   if states:
    a=json.loads(states[-1])
    if a['up']//60==k and len(a['fc'])==75:
     print(json.dumps(a,separators=(',',':')),file=out)
     print(k,a['seq'],a['errors'],a['fc'][1::15],a['fc'][4::15],flush=True)
     if k>=155:break
     time.sleep(max(1,(k+1)*60+3-latest()/1000))
     continue
  time.sleep(1)
