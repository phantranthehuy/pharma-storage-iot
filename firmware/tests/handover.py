"""Read event times from ESP uptime, excluding duplicate disconnect attempts."""
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'evidence'
lines=(p/'lte-retest.log').read_text().splitlines()
start=max(i for i,l in enumerate(lines) if l.endswith(' CONNECT') and any('TEST WIFI_IP' in r for r in lines[i:i+200]))
data=[l for l in lines[start:] if ' SAMPLE ' in l or ' TEST ' in l and any(k in l for k in ('WIFI_', 'PPP_', 'APN ', 'HTTPS ', 'PPP tx'))]
(p/'handover.log').write_text('\n'.join(data)+'\n')
lost=None
for line in data:
 f=line.split()
 if f[1]=='SAMPLE' or f[2] in ['APN','PPP']: continue
 t=int(f[3])
 if f[2]=='WIFI_LOST':lost=t
 print(line, (t-lost)/1000 if lost is not None else '-')
