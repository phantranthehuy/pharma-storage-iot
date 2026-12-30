from pathlib import Path
import json,statistics,csv
folder=Path("evidence")
samples={}
events={}
for l in (folder/'serial.log').read_text().splitlines():
 if l[:19]<'2026-12-17T23:21:56':continue
 if ' SAMPLE ' in l and len(l.split())==15:
  dt,_,ms,seq,ok,addr,t,h,errors,wifi,ppp,radio,csq,sms,pairs=l.split()
  if int(seq) in samples:break
  samples[int(seq)]=(dt,int(ms),int(seq),int(ok),int(addr),float(t),float(h),int(errors),int(wifi),int(ppp),int(pairs))
for l in (folder/'minutes.jsonl').read_text().splitlines():
 a=json.loads(l);events[a['up']//60]=a
end=max(events)
rows=[r for r in samples.values() if r[1] <= end*60000+1000]
times=[r[1] for r in rows];delta=[b-a for a,b in zip(times,times[1:])]
def stats(arr):return [min(arr),statistics.mean(arr),max(arr)]
print('Minute',end,'samples',len(rows),'start/end',rows[0][0],rows[-1][0])
print('intervals',stats(delta),'sequence gaps',rows[-1][2]-len(rows),'invalid',sum(not r[3] for r in rows),'error count',rows[-1][7])
for col in [5,6]:print(col,stats([r[col] for r in rows if r[3]]))
def save(file,header,data):
 with (folder/file).open('w') as out:
  wr=csv.writer(out);wr.writerow(header.split());wr.writerows(data)
save('sht30.csv','time uptime_ms seq valid address t rh errors wifi ppp pairs5',rows)
labels=[];check=[];plot=[]
for i,h in enumerate([5,10,20,30,60]):
 idx=15*i
 fc=events[end]['fc'][idx:idx+15]
 scores=[]
 for minute,a in sorted(events.items()):
  v=a['fc'][idx:idx+15]
  if not v[0] or minute+h>end:continue
  old=samples.get(minute*30+1);target=samples.get((minute+h)*30+1)
  if not old or not target or not old[3] or not target[3]:continue
  if abs(old[1]-minute*60000)>1000 or abs(target[1]-(minute+h)*60000)>1000:continue
  scores.append([abs(v[2]-target[5]),abs(v[3]-target[6]),abs(old[5]-target[5]),abs(old[6]-target[6])])
  check.append([h,minute,minute+h,old[5],old[6],v[2],v[3],target[5],target[6]]+scores[-1])
  if h==5:plot.append([minute+h,target[5],target[6],v[2],v[3]])
 print('H',h,'pairs',fc[1],'n',fc[4],'errors',fc[5:9],'independent n',len(scores))
 if scores:
  diff=max(abs(statistics.mean(col)-ref)for col,ref in zip(zip(*scores),fc[5:9]))
  print('Crosscheck max diff',diff)
  if len(scores)==fc[4]:assert diff<.0011
 labels.append([h,fc[1],fc[4]]+([fc[5],fc[7],fc[6],fc[8]] if fc[4] else [None]*4))
save('scorecard.csv','minutes pairs scored temp_mae temp_hold rh_mae rh_hold',labels)
save('validation.csv','horizon origin target t0 h0 pt ph t1 h1 abs_t abs_h hold_t hold_h',check)
save('live5.csv','min t h pt ph',plot)
