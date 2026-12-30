"""Extract contiguous float states, without inferring physical water level from the original firmware."""
from pathlib import Path
import csv,itertools,statistics
def region(x):
 if 350<=x<=950:return 'C'
 if 1300<=x<=2300:return 'O'
 return '!'
def trace():
 session=0
 for line in Path('evidence/bench.log').read_text().splitlines():
  f=line.split()
  if len(f)<2:continue
  if f[1]=='CONNECT':session+=1
  if len(f)==13 and f[1]=='IO':
   t,a,b,c,ma,u,level,buzz,shadow,lock,pwm=map(int,f[2:])
   yield (session,''.join(map(region,(a,b,c))),f[0],t,a,b,c,level,buzz,shadow,lock,pwm)
if __name__=='__main__':
 with open('evidence/float_segments.csv','w') as out:
  w=csv.writer(out)
  w.writerow('session contacts begin end n gpio5_min gpio5_med gpio5_max gpio6_min gpio6_med gpio6_max gpio7_min gpio7_med gpio7_max level peak_cmd peak_pwm'.split())
  for k,grp in itertools.groupby(trace(),key=lambda r:r[:2]):
   rows=list(grp);cols=list(zip(*rows))
   data=[fn(c) for c in cols[4:7] for fn in (min,statistics.median,max)]
   w.writerow([*k,rows[0][2],rows[-1][2],len(rows),*data,rows[-1][7],max(cols[9]),max(cols[11])])
   if len(rows)>5:print(k,rows[0][2][11:],len(rows),data,rows[-1][7],max(cols[9]),max(cols[11]))
 # Host time, including the pause for updating the buzzer test duration.
 import datetime
 start=None
 with open('evidence/rise.csv','w') as out:
  w=csv.writer(out);w.writerow(['sec','gpio5','gpio6','gpio7','level'])
  prev=None
  for session,state,when,_,a,b,c,*other in trace():
   if session>2 or when>'2026-12-18T06:38:21.429':break
   t=datetime.datetime.fromisoformat(when)
   start=start or t
   elapsed=round((t-start).total_seconds(),3)
   mapped={'CCC':0,'CCO':1,'COO':2,'OOO':3}.get(state,-1)
   if session!=prev and prev is not None:w.writerow([elapsed-.1,'nan','nan','nan','nan'])
   prev=session
   w.writerow([elapsed,a,b,c,mapped])
 # The SHOT record precedes buffered LOAD rows. Their first field is device time
 # relative to the trigger, not the arrival time of the USB message.
 with open('evidence/load.csv','w') as out:
  w=csv.writer(out)
  w.writerow(['shot','ms','gpio1_mv','level','gpio10'])
  shot=0
  for line in Path('evidence/bench.log').read_text().splitlines():
   f=line.split()
   if f[1:3]==['SHOT','end']:
    shot+=1
    print('Pulse',shot,' '.join(f[3:]))
   if f[1:2]==['LOAD']:
    w.writerow([shot,*map(int,f[2:])])
