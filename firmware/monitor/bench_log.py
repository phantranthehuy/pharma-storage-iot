"""Log IO only. Commands expire in two seconds and are discarded on reconnect."""
import datetime, pathlib, serial, sys, time
from serial.tools.list_ports import comports
req=pathlib.Path('.private/benchcmd')
def clear():
 req.unlink(missing_ok=True)
def stamp(*args):
 print(datetime.datetime.now().isoformat(timespec='milliseconds'),*args,file=out)
with open('evidence/bench.log','a',buffering=1) as out:
 while True:
  clear()
  port=next((p.device for p in comports() if p.serial_number==sys.argv[1] and p.vid==0x303a and p.pid==0x1001),None)
  if port:
   try:
    with serial.Serial(port,115200,timeout=.25) as s:
     stamp('CONNECT')
     while True:
      line=s.readline().decode(errors='ignore').strip()
      if line.startswith(('IO ','AUTO ','AUTO_ARM ','AUTO_STOP ','SHOT ','LOAD ','PIN ','BEEP ','SAMPLE ','TEST STA','E (','Guru ','abort','assert failed','Backtrace:')):
       stamp(line)
      if req.exists() and line.startswith('IO '):
       t=req.stat().st_mtime
       msg=req.read_text().strip();clear()
       if msg in ['B','!','@P','@R','@A','@H','@L'] and time.time()-t<2 and line.startswith('IO '):
        s.write(msg.encode());stamp('CMD',msg)
   except (OSError,serial.SerialException):stamp('DISCONNECT')
  time.sleep(.6)
