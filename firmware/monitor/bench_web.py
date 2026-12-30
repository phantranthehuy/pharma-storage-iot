import json,re,sys,urllib.request,pathlib,time
key=re.search('READKEY "([^"]+)"',pathlib.Path('monitor/main/private.hpp').read_text())[1]
url='http://'+sys.argv[1]+'/api/state'
last=None
with open('evidence/bench_web.jsonl','a',buffering=1) as f:
 for i in range(160):
  try:
   a=json.load(urllib.request.urlopen(urllib.request.Request(url,headers={'X-Key':key}),timeout=2))
   assert a['bench']==1 and a['harness']==1 and a['duty']==0
   if last!=a['level']:
    print(a['up'],a['level'],a['mv'],a['alarm'],flush=True);last=a['level']
   print(json.dumps(a),file=f)
  except OSError:pass
  time.sleep(.8)
