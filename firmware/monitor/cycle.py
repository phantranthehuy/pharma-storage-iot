from pathlib import Path
from time import sleep,monotonic
log=Path('evidence/serial.log')
def cmd(c):
 Path('.private/request').write_text(c)
 print(c,flush=True);sleep(1)
def wait(pred,timeout):
 end=monotonic()+timeout
 while monotonic()<end:
  v=[x.split() for x in log.read_text().splitlines() if ' SAMPLE ' in x][-1]
  if pred(v):return True
  sleep(1)
 return False
if not wait(lambda v:v[9]=='1',50):raise SystemExit('no wifi')
cmd('P');sleep(10);cmd('D')
if wait(lambda v:v[9]=='0' and v[10]=='1',80):cmd('P');sleep(10)
if wait(lambda v:v[9]=='1' and v[10]=='0',60):
 cmd('P');sleep(10);cmd('I')
else:print('Wi-Fi recovery timeout')
