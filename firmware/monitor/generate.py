from pathlib import Path
import os,json,secrets
root=Path(__file__).resolve().parent
src=root.parent/'main'
out=root/'main'
key=out/'private.hpp'
if not key.exists():
 key.write_text('#pragma once\n'+''.join('#define '+k+' '+json.dumps(v)+'\n' for k,v in dict(WIFI1=os.environ['R12_SSID'],PASS1=os.environ['R12_PASS'],PHONE=os.environ['R12_PHONE'],READKEY=secrets.token_hex(12)).items())+'#define MODEM_BOOT true\n#define FIELD_MODE false\n#define R12_REAL_PUMP_TEST 0\n#define SMS_ENABLED false\n#define CALL_ENABLED false\n')
 key.chmod(0o600)
s=(src/'main.cpp').read_text().replace('"settings.hpp"','"private.hpp"')
def part(a,b):return s[s.index(a):s.index(b,s.index(a)+1)]
a=s[:s.index('static adc_oneshot_unit')]+'static unsigned seq=0,errors=0;\n'+part('static i2c_master_bus_handle','static void outputs')
a+=part('static void number','static double field').replace('put("up",','put("monitor",1);put("seq",::seq);put("errors",errors);put("up",')
a+=part('extern const char html',' sockaddr_storage local')+''' if(r->method!=HTTP_GET)return httpd_resp_send_err(r,HTTPD_403_FORBIDDEN,"read only");
'''+part(' httpd_resp_set_hdr(r,"Cache-Control"',' if(r->method==HTTP_POST)')+part(' char* data=snapshot();auto rc','static void network')
a+='static void hardware(){\n'+part(' i2c_master_bus_config_t bc','extern "C" void app_main').replace(',"/api/cmd"}','}')
a+=part('extern "C" void app_main',' size_t n=sizeof cfg')+part(' size_t size=sizeof key',' if(xTaskCreate(loopTask').replace(' hardware();wifi();',' hardware();wifi();')
a=a.replace('strcmp(token,key)','strcmp(token,READKEY)').replace('static bool dirty=false,modelDirty=false;','').replace('armed=0,beep=0,silent=0','armed=0,silent=0')
a=a.replace('static bool sht','static int addr=0;\nstatic bool sht').replace('t=-45+','addr=d==dev[0]?68:69;t=-45+')
(out/'monitor.cpp').write_text(a+(root/'control.inc').read_text())
m=(src/'modem.cpp').read_text().replace('"settings.hpp"','"private.hpp"')
m=m[:m.index('static void notifyPhone')]+(root/'sms.inc').read_text()+m[m.index('static esp_err_t tx'):]
m=m.replace('ppp&&*APN&&','ppp&&').replace('if(at(cmd)&&at("ATD','if(at("ATD').replace('lastDial=ms();char cmd[120];','lastDial=ms();').replace('if(alarm)notifyPhone(alarm);','if(alarm)notifyPhone();')
m='\n'.join(l for l in m.splitlines() if 'CGDCONT=' not in l)
(out/'radio.cpp').write_text(m+'\n')
m=m.replace('  while(modemOn){',(root/'diag.inc').read_text()+'  while(modemOn){').replace('if(!at("AT")){radioState=-1;delay(1200);continue;}', '''if(!at("AT")){radioState=-1;printf("TEST AT timeout bytes=%u rx=%d\\n",(unsigned)strlen(reply),gpio_get_level(GPIO_NUM_18));delay(3200);continue;}''')
m=m.replace(' esp_netif_driver_ifconfig_t drv', (root/'uart_check.inc').read_text()+' esp_netif_driver_ifconfig_t drv')
m=m.replace('static char reply[768];','static char reply[768];\nstatic int rxBytes;').replace('int n=0;reply[0]=0;', 'int n=0;rxBytes=0;reply[0]=0;').replace('reply[n]=0;', 'reply[n]=0;rxBytes=n;')
m=m.replace('(unsigned)strlen(reply)','(unsigned)rxBytes')
m=m.replace('uart_set_pin(port,17,18,UART_PIN_NO_CHANGE,UART_PIN_NO_CHANGE);', 'ESP_ERROR_CHECK(uart_set_pin(port,17,18,UART_PIN_NO_CHANGE,UART_PIN_NO_CHANGE));')
# Report real registration and signal responses without logging phone numbers or identifiers.
m=m.replace('   signalRSSI=r>=0', '   printf("TEST CSQ parsed=%d bytes=%d\\n",r,rxBytes);\n   signalRSSI=r>=0')
m=m.replace('   if(reg!=1&&reg!=5)', '   printf("TEST CEREG parsed=%d bytes=%d\\n",reg,rxBytes);\n   if(reg!=1&&reg!=5)')
m=m.replace('   if(!at("AT+CPIN?")||!strstr(reply,"READY")){', '   bool ready=at("AT+CPIN?")&&strstr(reply,"READY");\n   printf("TEST SIM ready=%d bytes=%d\\n",ready,rxBytes);\n   if(!ready){')
m=m.replace('(unsigned)strlen(reply)','(unsigned)rxBytes')
(out/'radio.cpp').write_text(m)

(out/'index.html').write_bytes((src/'index.html').read_bytes())
import sys
if '--bench' in sys.argv:
 a=(out/'monitor.cpp').read_text()
 a=a.replace('static void hardware(){',part('static adc_oneshot_unit','static i2c_master_bus_handle')+(root/'pulse.inc').read_text()+(root/'bench.inc').read_text()+part('static void hardware(){',' i2c_master_bus_config_t bc'))
 a=a.replace('put("monitor",1);','put("monitor",1);put("bench",1);')
 a=a.replace('if(xTaskCreate(modemTask,"lte",8192,nullptr,5,nullptr)!=pdPASS)abort();','modemOn=false; if(xTaskCreate(bench,"bench",5120,nullptr,7,nullptr)!=pdPASS)abort();')
 a=a[:a.index('  int c=getchar();if(c==EOF)clearerr(stdin);\n  if(c==\'X\')')]+a[a.index('  if(!wifiUp){shown=false;'):]
 a=a.replace('alarms=(!ok?1:0)', 'alarms=(level<0?2:level==3?4:0)|(!ok?1:0)')
 a=a.replace('p.minute(temp,rh,-1,false,ok)','p.minute(temp,rh,level,false,ok)')
 (out/'monitor.cpp').write_text(a)
 if '--locked' in sys.argv:
  a=a[:a.index('// Only for the unloaded')]+a[a.index('static void bench(void*'):]
  a=a.replace(' char seqCmd=0;int64_t arm=0;','')
  a=a[:a.index("  if(c=='@')")]+a[a.index("  if(c=='B'"):]
  (out/'monitor.cpp').write_text(a)
 if '--shot' in sys.argv and '--locked' not in sys.argv:
  a=a[:a.index('// Only for the unloaded')]+(root/'shot.inc').read_text()+a[a.index('static void bench(void*'):]
  a=a[:a.index(' ledc_timer_config_t timer')]+a[a.index(' adc_oneshot_unit_init_cfg_t ac'):]
  a=a.replace("if(c=='P'&&seqCmd&&now<arm&&now>until)unloaded();","if(c=='R'&&seqCmd&&now<arm&&now>until)singlePulse();")
  (out/'monitor.cpp').write_text(a)
 if '--auto' in sys.argv and '--locked' not in sys.argv and '--shot' not in sys.argv:
  a=a[:a.index('// Only for the unloaded')]+(root/'auto_bench.inc').read_text()+a[a.index('static void hardware(){'):]
  (out/'monitor.cpp').write_text(a)
if '--itel' in sys.argv:
 assert '--bench' not in sys.argv
 m=m.replace('demo1712','demo1812retry').replace('TEST 1712','TEST 1812')
 i=m.index(' if(at("AT+CMGF')
 j=m.index('  send("R12 Lite',i)
 m=m[:i]+r''' char cmd[64];
 const char* dst=PHONE;
 snprintf(cmd,sizeof cmd,"AT+CMGS=\"%s%s\"",*dst=='0'?"+84":"",*dst=='0'?dst+1:dst);
 at("AT+CMEE=2");
 bool ok=at("AT+CMGF=1");
 printf("TEST SMS format=%d\n",ok);
 if(ok)ok=at("AT+CSCS=\"GSM\"");
 printf("TEST SMS charset=%d\n",ok);
 if(ok)ok=at(cmd,">",5000);
 printf("TEST SMS prompt=%d\n",ok);
 if(ok){
'''+m[j:]
 m=m.replace(' printf("TEST SMS status=',r''' int err=-1;auto e=strstr(reply,"+CMS ERROR:");
 if(e)sscanf(e,"+CMS ERROR: %d",&err);
 printf("TEST SMS cms=%d\n",err);
 printf("TEST SMS status=''')
 m=m.replace('static esp_err_t tx(', 'static std::atomic<unsigned> ntx{},nrx{};\nstatic esp_err_t tx(').replace('{return uart_write_bytes','{ntx+=n;return uart_write_bytes')
 m=m.replace('if(n>0)esp_netif_receive(ppp,buf,n,nullptr);','if(n>0){nrx+=n;esp_netif_receive(ppp,buf,n,nullptr);}')
 m=m.replace('if(at("ATD',r'''bool apn=at("AT+CGDCONT=1,\"IP\",\"m9-itelecom\"");
    printf("TEST APN ok=%d\n",apn);
    ntx=0;nrx=0;
    if(apn&&at("ATD''').replace('esp_netif_action_stop(ppp',r'''printf("TEST PPP tx=%u rx=%u\n",ntx.load(),nrx.load());
     esp_netif_action_stop(ppp''')
 assert 'm9-itelecom' in m
 (out/'radio.cpp').write_text(m)
 m=m.replace('int64_t lastDial=-60000;', 'int64_t lastDial=-60000;bool wifiSeen=false;').replace('if(ppp&&!wifiUp', 'if(wifiUp)wifiSeen=true;\n   if(ppp&&wifiSeen&&!wifiUp')
 (out/'radio.cpp').write_text(m)
if '--handover' in sys.argv:
 assert '--itel' in sys.argv
 a=(out/'monitor.cpp').read_text()
 a=a.replace('wifiUp=true;return;',r'printf("TEST WIFI_IP %lld\n",ms());wifiUp=true;return;').replace('if(id==WIFI_EVENT_STA_DISCONNECTED)wifiUp=false;',r'if(id==WIFI_EVENT_STA_DISCONNECTED&&wifiUp.exchange(false))printf("TEST WIFI_LOST %lld\n",ms());')
 a=a.replace("  if(c=='S'&&wifiUp&&radioState==3&&!sendState)alertPending=16;",'')
 a=a.replace("  if(c=='P'&&", """  static int previous=0;
  int path=wifiUp&&!pppUp?1:(!wifiUp&&pppUp?2:0);
  if(path!=previous&&path)c='P';
  previous=path;
  if(c=='P'&&""")
 m=m.replace('if(id==IP_EVENT_PPP_GOT_IP)pppUp=true;',r'if(id==IP_EVENT_PPP_GOT_IP){printf("TEST PPP_IP %lld\n",ms());pppUp=true;}')
 assert 'TEST WIFI_LOST' in a and 'TEST PPP_IP' in m
 (out/'monitor.cpp').write_text(a)
 (out/'radio.cpp').write_text(m)
if '--flood' in sys.argv:
 assert len(sys.argv)==2 or sys.argv[1:]==['--flood','--voice-info']
 a=(out/'monitor.cpp').read_text()
 a=a.replace('static void hardware(){',part('static adc_oneshot_unit','static i2c_master_bus_handle')+part('static void hardware(){',' i2c_master_bus_config_t bc'))
 a=a[:a.index(' ledc_timer_config_t timer')]+a[a.index(' adc_oneshot_unit_init_cfg_t ac'):]
 gate=part('   if(!alarms){alarmsSince','   if(now>=nextLearn)').replace('CALL_ENABLED','true')
 i=a.index('  if(c==\'D\'')
 j=a.index('  if(!wifiUp){shown',i)
 a=a[:i]+r'''  static int64_t lastSend=-900000,lastCritical=-900000,alarmsSince=0,expiry=0,nextLog=0;
  static int prior=-9;
  static bool queued=false;
  int v[5];for(int i=0;i<5;i++)v[i]=measure(i);
  int l=levelOf(v);
  int64_t now=ms();
  if(c=='F'&&l>=0&&l<3&&radioState==3&&!queued){
   expiry=now+180000;printf("TEST ARMED %lld\n",now);
  }
  if(c=='X'||c=='!')expiry=0;
  int alarms=expiry>now&&l==3&&!queued?4:0;
  if(!queued){
'''+gate+r'''   if(lastSend==now){queued=true;printf("TEST FLOOD %lld\n",now);}
  }
  if(l!=prior||now>=nextLog){
   printf("TEST LEVEL %lld level=%d armed=%d queued=%d pump=0\n",now,l,int(expiry>now&&!queued),int(queued));
   prior=l;nextLog=now+1000;
  }
'''+a[j:]
 orig=(src/'modem.cpp').read_text()
 fun=orig[orig.index('static void notifyPhone'):orig.index('static esp_err_t tx')].replace('CALL_ENABLED','true')
 fun=fun.replace('  callState=at',r'''  printf("TEST DIAL %lld\n",ms());
  callState=at''').replace('  if(callState==1)delay(20000);',r'''  printf("TEST DIAL_ACK %lld result=%d\n",ms(),callState.load());
  if(callState==1){
   auto end=ms()+20000;
   while(ms()+1300<end&&modemOn){
    delay(900);
    if(at("AT+CLCC","OK",350)){
     auto p=strstr(reply,"+CLCC:");int state=-1;
     if(p)sscanf(p,"+CLCC: %*d,%*d,%d",&state);
     printf("TEST CLCC %lld state=%d\n",ms(),state);
     if(!p)break;
    }
   }
  }''').replace('if(!at("ATH"))at("AT+CHUP");',r'''bool done=at("ATH")||at("AT+CHUP");printf("TEST HANGUP %lld ok=%d\n",ms(),done);''')
 m=m[:m.index('#include "nvs.h"')]+fun+m[m.index('static esp_err_t tx'):]
 m=m.replace('if(alarm)notifyPhone();','if(alarm==4)notifyPhone(alarm);').replace('if(ppp&&!wifiUp','if(false&&ppp&&!wifiUp')
 assert 'if(alarm==4)' in m and '#define SMS_ENABLED false' in key.read_text()
 (out/'monitor.cpp').write_text(a)
 (out/'radio.cpp').write_text(m)
 if '--voice-info' in sys.argv:
  m=m.replace('  printf("TEST DIAL %lld',r'''  at("AT+CMEE=1");
  snprintf(cmd,sizeof cmd,"ATD%s%s;",PHONE[0]=='0'?"+84":"",PHONE[0]=='0'?PHONE+1:PHONE);
  printf("TEST DIAL %lld''')
  m=m.replace('  if(callState==1){',r'''  if(callState!=1){
   int code=-1;auto err=strstr(reply,"+CME ERROR:");
   if(err)sscanf(err,"+CME ERROR: %d",&code);
   printf("TEST FAILURE cme=%d error=%d carrier=%d busy=%d\n",code,!!strstr(reply,"ERROR"),!!strstr(reply,"NO CARRIER"),!!strstr(reply,"BUSY"));
   if(at("AT+CEER")){
    auto e=strstr(reply,"+CEER:");int id=-1,cause=-1;
    if(e)sscanf(e,"+CEER: %d,%d",&id,&cause);
    printf("TEST CEER id=%d cause=%d\n",id,cause);
   }
  }
  if(callState==1){''')
  m=m.replace('   radioState=3;',r'''   static bool info=false;
   if(!info){
    info=true;
    for(auto q:{"AT+CREG?","AT+VOLTESETTING?","AT+CAVIMS?","AT+CLCC","AT+CLCC=?","AT+CEER","AT+CGMM"}){
     bool ok=at(q);int x=-1,y=-1;auto p=strchr(reply,':');
     if(p&&ok)sscanf(p+1,"%d,%d",&x,&y);
     printf("TEST VOICE %s ok=%d a=%d b=%d model7680=%d\n",q,ok,x,y,!!strstr(reply,"7680"));
    }
   }
   radioState=3;''')
  (out/'radio.cpp').write_text(m)
