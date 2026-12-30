import serial,time,sys,pathlib,datetime,re
p=pathlib.Path('evidence')
s=serial.Serial('/dev/cu.usbmodem1101',115200,timeout=.3)
with (p/'serial.log').open('a',buffering=1) as log:
 end=time.monotonic()+10800
 while time.monotonic()<end:
  f=pathlib.Path('.private/request')
  if f.exists():
   cmd=f.read_text().strip();f.unlink()
   if cmd in ['P','D','W','S','I','X']:
    s.write(cmd.encode());print(datetime.datetime.now().isoformat(),'CMD',cmd,file=log)
  line=s.readline().decode(errors='replace').strip()
  if line.startswith(('TEST ','SAMPLE ','STATE ','Guru ','abort','E (','assert failed','ESP_ERROR_CHECK','Backtrace:')) and 'key' not in line.lower():
   print(datetime.datetime.now().isoformat(),line,file=log)
