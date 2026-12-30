"""Extract supervised trials after the LEDC stop fix."""
from pathlib import Path
import csv
p=Path(__file__).resolve().parents[1]/'evidence'
active=False
with (p/'auto.csv').open('w') as out:
 w=csv.writer(out)
 w.writerow(['arm','ms','level','duty_pct','filtered_mV','enabled','lock'])
 for line in (p/'bench.log').open():
  f=line.split()
  if len(f)<3 or f[0]<'2026-12-18T07:40': continue
  if f[1]=='AUTO_ARM':
   active=True
   start=int(f[2])
   stamp=f[0]
   prev=None
  elif active and f[1]=='AUTO':
   row=[stamp,int(f[2])-start,*f[7:9],f[6],*f[9:11]]
   w.writerow(row)
   if prev!=f[7:9]:print(*row)
   prev=f[7:9]
   if f[9]=='0':active=False
