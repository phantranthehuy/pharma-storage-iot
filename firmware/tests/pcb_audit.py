"""Cross-check a fixed snapshot of acknowledged USB uploads and CSV export against SQLite."""
from pathlib import Path
from datetime import datetime
import csv,re
base=Path(__file__).resolve().parents[1]/'evidence'
rows=list(csv.DictReader((base/'pcb-aws.csv').open()))
byid={(r['boot'],r['seq']):r for r in rows}
byts={int(r['ts']):r for r in rows}
assert len(rows)==len(byid)==len(byts)>0
usb=(base/'net-usb.log').read_text()
ack={(b,s):p for b,s,p in re.findall(r'upload boot=(\d+) seq=(\d+) path=(\w+) cloud=1',usb)}
for k,r in byid.items():
 assert k in ack and r[ack[k].lower()]=='1' and r['duty']=='0' and r['fc']=='75'
print('SQLite rows matched to USB acknowledgments',len(byid))
for b in dict.fromkeys(r['boot'] for r in rows):
 group=[r for r in rows if r['boot']==b]
 print('boot',b,'seq',group[0]['seq'],group[-1]['seq'],'count',len(group),'PPP only',sum(r['wifi']=='0' and r['ppp']=='1' for r in group))
 for a,c in zip(group,group[1:]):
  if a['wifi']!=c['wifi']:print('switch',a['seq'],c['seq'],'server gap ms',int(c['ts'])-int(a['ts']))
data=list(csv.reader((base/'pcb-export.csv').open(encoding='utf-8-sig')))[1:]
assert data
for line in data:
 ts=round(datetime.fromisoformat(line[0].replace('Z','+00:00')).timestamp()*1000)
 r=byts[ts]
 for idx,name in [(1,'t'),(2,'rh'),(3,'level'),(5,'alarm'),(6,'duty')]:
  assert abs(float(line[idx])-float(r[name]))<=0.000501
print('CSV timestamps, temperature, RH, level, alarm and PWM matched',len(data))
