#include "esp_system.h"
#include "core.hpp"
#include "settings.hpp"
#include "modem.hpp"
#include <cstring>
#include <cstdio>
#include <ctime>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/semphr.h"
#include "driver/gpio.h"
#include "driver/i2c_master.h"
#include "driver/ledc.h"
#include "esp_adc/adc_oneshot.h"
#include "esp_adc/adc_cali_scheme.h"
#include "esp_http_server.h"
#include "esp_http_client.h"
#include "esp_crt_bundle.h"
#include "esp_netif_sntp.h"
#include "esp_wifi.h"
#include "esp_timer.h"
#include "esp_task_wdt.h"
#include "esp_random.h"
#include "bootloader_random.h"
#include "nvs_flash.h"
#include "cJSON.h"
#include "lwip/sockets.h"
static int64_t ms(){return esp_timer_get_time()/1000;}
static void delay(int t){vTaskDelay(pdMS_TO_TICKS(t));}
static SemaphoreHandle_t guard;
struct Guard{Guard(){xSemaphoreTake(guard,portMAX_DELAY);}~Guard(){xSemaphoreGive(guard);}};
static Config cfg;
static Learner ml;
static Predictor<60> hour;
static Predictor<5> five;
static Predictor<20> twenty;
static Predictor<30> thirty;
static int64_t learnedAt;
static Pump pump;
static bool permit=false;
static std::atomic<int> receipt{0};
static nvs_handle_t kv,modeStore;
static uint8_t savedMode=0;
static std::atomic<int> otaStatus{0}; static bool restoring=false;
static bool saveMode(bool automatic,int fault){
 uint8_t value=(permit?1:0)|(automatic?2:0)|(fault<<2);
 if(value==savedMode)return true;
 if(nvs_set_u8(modeStore,"mode7",value)!=ESP_OK||nvs_commit(modeStore)!=ESP_OK)return false;
 savedMode=value;return true;
}
static bool dirty=false,modelDirty=false;
static int mv[5]={-1,-1,-1,-1,-1},level=-1,ma=-1,alarms=0;
static int64_t armed=0,beep=0,silent=0;
static float temp=0,rh=0;
static bool sensor=false,validPrediction=false,realTestConfigured=false;
static char key[25],ssid[24];
static std::atomic<int> cloud{};
static adc_oneshot_unit_handle_t adc;
static adc_cali_handle_t cal[5]{};
static const adc_channel_t channels[]={ADC_CHANNEL_4,ADC_CHANNEL_5,ADC_CHANNEL_6,ADC_CHANNEL_0,ADC_CHANNEL_3};
static int measure(int k){
 if(!cal[k])return -1;
 int raw[7],v;
 for(auto &a:raw)if(adc_oneshot_read(adc,channels[k],&a)!=ESP_OK)return -1;
 std::sort(raw,raw+7);
 return adc_cali_raw_to_voltage(cal[k],raw[3],&v)==ESP_OK?v:-1;
}
static i2c_master_bus_handle_t bus;
static i2c_master_dev_handle_t dev[2];
static bool sht(float& t,float& h){
 uint8_t cmd[]={0x24,0},b[6];
 for(auto d:dev){
  if(i2c_master_transmit(d,cmd,2,30)!=ESP_OK)continue;
  delay(20);
  if(i2c_master_receive(d,b,6,30)!=ESP_OK||crc8(b)!=b[2]||crc8(b+3)!=b[5])continue;
  t=-45+175.f*(256*b[0]+b[1])/65535;h=100.f*(256*b[3]+b[4])/65535;return true;
 }
 return false;
}
static void outputs(){
#if R12_NET_CHECK
 gpio_set_level(GPIO_NUM_10,0);
 gpio_set_level(GPIO_NUM_11,0);
#else
 ledc_set_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0,pump.duty*1023/100);
 ledc_update_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0);
 gpio_set_level(GPIO_NUM_11,ms()<beep||(((alarms|(alarms&64?8:0))&pump.policy.mask)&&cfg.buzzer&&ms()>=silent&&ms()%3000<400));
#endif
 gpio_set_level(GPIO_NUM_15,ms()%(alarms?400:2000)<150);
}
static void loopTask(void*){
 ESP_ERROR_CHECK(esp_task_wdt_add(nullptr));
 int64_t nextRead=0,nextLearn=60000,button=0,lastSend=-900000,alarmsSince=0,ts=0,hs=0,lastOk=-10000;
 int mins=0;int64_t lastFault=-900000,longSince=0,lastLong=-900000,lastHigh=-900000,highSince=0,pumpFaultSince=0;
 while(true){
  int samples[5];for(int i=0;i<5;i++)samples[i]=measure(i);
  float t=0,h=0;bool read=ms()>=nextRead,good=read&&sht(t,h);
  int64_t now=ms();
  {
   Guard g;
   if(!gpio_get_level(GPIO_NUM_0)){
    if(!button)button=now;
    if(button>0&&now-button>2000){armed=now+60000;button=-1;
     if(FIELD_MODE&&!permit&&!pump.lock&&!pump.enabled){
      permit=true;armed=0;
      if(!saveMode(false,0))permit=false;
     }}
   }else button=0;
   memcpy(mv,samples,sizeof mv);
   level=levelOf(mv);ma=mv[3]<0?-1:std::max(0,(mv[3]-cfg.zeroMV)/2);
   if(read){
    nextRead=now+2000;
    if(good){lastOk=now;temp=t+cfg.offsetT;rh=clamp(h+cfg.offsetH,0.f,100.f);}
   }
   sensor=now-lastOk<5500;
   if(sensor&&(temp>cfg.high||temp<cfg.low)){if(!ts)ts=now;}else ts=0;
   if(sensor&&(rh>cfg.rhHigh||rh<cfg.rhLow)){if(!hs)hs=now;}else hs=0;
   if(restoring&&now>=6000){
    restoring=false;
    pump.enabled=sensor&&level>=0&&level==pump.prev&&now-pump.stable>=3000&&ma>=0&&ma<40&&cfg.tuned()&&pump.policy.valid()&&otaStatus.load()==0;
   }
   pump.tick(cfg,now,level,ma,sensor,R12_REAL_PUMP_TEST);

   alarms=(!sensor?1:0)|(level<0?2:0)|(level==3?4:0)|(pump.lock||ma<0?8:0)|
      (ts&&now-ts>=cfg.delaySec*1000?16:0)|(hs&&now-hs>=cfg.delaySec*1000?32:0)|(pump.runningLong(now,level)?64:0);
   if(!alarms){alarmsSince=0;alertPending=0;}
   else if(!alarmsSince)alarmsSince=now;
   if(alarms&4){if(!highSince)highSince=now;}else highSince=0;
   if(alarms&8){if(!pumpFaultSince)pumpFaultSince=now;}else pumpFaultSince=0;
   if(alarms&64){if(!longSince)longSince=now;}else longSince=0;
   int eligible=alarms;
   if(!longSince||now-longSince<5000)eligible&=~64;
   if(!highSince||now-highSince<5000)eligible&=~4;
   if(!pumpFaultSince||now-pumpFaultSince<5000)eligible&=~8;
   if(!alarmsSince||now-alarmsSince<5000)eligible&=64;
   alertPending&=eligible;
   if(FIELD_MODE)eligible&=76;
   if(eligible&&modemOn&&(smsNumber.load()||SMS_ENABLED||CALL_ENABLED)&&
      (now-lastSend>=900000||((eligible&8)&&now-lastFault>=900000)||((eligible&64)&&now-lastLong>=900000)||((eligible&4)&&now-lastHigh>=900000))){
    int threshold=pump.lock==2?cfg.maxMA:pump.lock==3?cfg.runSec:pump.lock==4?cfg.minMA:pump.policy.limit;
    alertDetail.store(pump.lock*1000+threshold);
    alertPending=eligible;lastSend=now;
    if(eligible&8)lastFault=now;
    if(eligible&64)lastLong=now;
    if(eligible&4)lastHigh=now;
   }
   if(now>=nextLearn){
    nextLearn=now+60000;ml.minute(temp,rh,level,pump.duty!=0,sensor);hour.minute(temp,rh,level,pump.duty!=0,sensor);five.minute(temp,rh,level,pump.duty!=0,sensor);twenty.minute(temp,rh,level,pump.duty!=0,sensor);thirty.minute(temp,rh,level,pump.duty!=0,sensor);learnedAt=now;validPrediction=sensor;
    if(++mins%60==0)modelDirty=true;
   }
   outputs();
   if(FIELD_MODE&&!saveMode(restoring||(pump.enabled&&!pump.manual),pump.lock)){
    restoring=false;pump.stop(1);outputs();
   }
   esp_task_wdt_reset();
  }
  delay(80);
 }
}
static void number(cJSON*o,const char*k,double v){cJSON_AddNumberToObject(o,k,v);}
template<int Horizon> static void addForecast(cJSON *array,const Predictor<Horizon>& p){
 double v[]={double(validPrediction&&sensor&&p.m.t.n>=30),double(p.m.t.n),p.pt,p.ph,double(p.m.t.scored),p.m.t.err,p.m.h.err,p.m.t.base,p.m.h.base,double(p.support),double(p.m.nLevel),double(p.m.correct),p.wet[0],p.wet[1],p.wet[2]};
 for(double x:v)cJSON_AddItemToArray(array,cJSON_CreateNumber(x));
}
static void compactNumbers(cJSON *item){
 if(cJSON_IsNumber(item)){
  double v=cJSON_GetNumberValue(item);
  cJSON_SetNumberValue(item,std::round(v*1000.0)/1000.0);
 }
 for(auto child=item->child;child;child=child->next)compactNumbers(child);
}
#include "update.hpp"
static char* snapshot(bool compact=false,uint32_t boot=0,uint32_t seq=0){
 wifi_ap_record_t ap{};
 bool associated=wifiUp&&esp_wifi_sta_get_ap_info(&ap)==ESP_OK;
 auto o=cJSON_CreateObject();
 {
 Guard g;
 auto put=[&](const char*k,double v){number(o,k,v);};
 put("fw",firmware());
 put("receipt",receipt.load());put("permit",permit);put("manual",pump.manual);
 put("remain",pump.manual?std::max<int64_t>(0,(pump.end-ms()+999)/1000):0);
 auto p=pump.policy;
 put("extraSec",pump.extraSec);put("pl",p.low);put("pm",p.mid);put("pHigh",p.high);put("start",p.start);put("rest",p.rest);put("limit",p.limit);put("mask",p.mask);put("otaStatus",otaStatus.load());
 if(R12_NET_CHECK)put("netCheck",1);
 if(boot){put("boot",boot);put("seq",seq);}
 put("up",ms()/1000);put("valid",sensor);put("t",temp);put("h",rh);put("level",level);put("ma",ma);put("harness",2);
 cJSON_AddItemToObject(o,"mv",cJSON_CreateIntArray(mv,5));
 put("duty",pump.duty);put("resume",pump.returnAuto);put("restoring",restoring);put("auto",restoring||(pump.enabled&&!pump.manual));put("test",pump.test);put("lock",pump.lock);put("alarm",alarms);
 put("arm",std::max<int64_t>(0,(armed-ms())/1000));put("mute",std::max<int64_t>(0,(silent-ms())/1000));
 put("realBench",R12_REAL_PUMP_TEST);put("realReady",realTestConfigured);put("field",FIELD_MODE);put("wifi",wifiUp.load());put("ppp",pppUp.load());put("radio",radioState.load());put("rssi",associated?ap.rssi:0);
 put("csqLast",signalRSSI.load());put("csqAge",csqTime.load()?unsigned(ms()/1000)-csqTime.load():-1);put("signalPending",signalCheck.load());put("csq",modemOn&&unsigned(ms()/1000)-csqTime.load()<=30?signalRSSI.load():-1);put("lte",modemOn.load());put("cloud",cloud.load());
 put("sms",sendState.load());put("call",callState.load());put("smsEnabled",smsNumber.load()!=0||SMS_ENABLED);put("smsTail",smsNumber.load()%10000);put("callEnabled",CALL_ENABLED);
 put("forecastAge",(ms()-learnedAt)/1000);
 auto fc=cJSON_CreateArray();cJSON_AddItemToObject(o,"fc",fc);
 addForecast(fc,five);addForecast(fc,ml);addForecast(fc,twenty);addForecast(fc,thirty);addForecast(fc,hour);
 put("n60",hour.m.t.n);put("ready60",validPrediction&&sensor&&hour.m.t.n>=30);
 put("pt60",hour.pt);put("ph60",hour.ph);put("support60",hour.support);
 put("et60",hour.m.t.err);put("eh60",hour.m.h.err);put("scored60",hour.m.t.scored);
 cJSON_AddItemToObject(o,"wet60",cJSON_CreateFloatArray(hour.wet,3));
 put("n",ml.m.t.n);put("ready",validPrediction&&sensor&&ml.m.t.n>=30);put("pt",ml.pt);put("ph",ml.ph);put("support",ml.support);
 cJSON_AddItemToObject(o,"wet",cJSON_CreateFloatArray(ml.wet,3));
 put("scored",ml.m.t.scored);put("et",ml.m.t.err);put("eh",ml.m.h.err);put("bt",ml.m.t.base);put("bh",ml.m.h.base);
 put("cases",ml.m.nLevel);put("correct",ml.m.correct);put("heap",esp_get_free_heap_size());
 put("low",cfg.low);put("high",cfg.high);put("rhLow",cfg.rhLow);put("rhHigh",cfg.rhHigh);
 put("offsetT",cfg.offsetT);put("offsetH",cfg.offsetH);put("delaySec",cfg.delaySec);put("minMA",cfg.minMA);put("maxMA",cfg.maxMA);put("runSec",cfg.runSec);put("zeroMV",cfg.zeroMV);put("buzzer",cfg.buzzer);
 }
 if(compact)compactNumbers(o);
 auto data=cJSON_PrintUnformatted(o);cJSON_Delete(o);return data;
}
static double field(cJSON*o,const char*k){return cJSON_GetNumberValue(cJSON_GetObjectItemCaseSensitive(o,k));}
static bool execute(cJSON*o,bool remote){
 auto cmd=cJSON_GetStringValue(cJSON_GetObjectItemCaseSensitive(o,"cmd"));
 if(!cmd)return false;
 auto is=[&](const char*v){return !strcmp(v,cmd);};
 Guard g;auto now=ms();
 if(is("stop")){restoring=false;if(pump.duty)pump.nextStart=now+pump.policy.rest*1000;pump.stop();armed=0;outputs();return !FIELD_MODE||saveMode(false,pump.lock);}
 if(is("mute")){auto t=field(o,"seconds");silent=now+(t==1800||t==3600?int(t):300)*1000;beep=0;outputs();return true;}
 if(restoring)return false;
 if(R12_NET_CHECK||otaStatus.load()==1||otaStatus.load()==-1)return false;
 if(FIELD_MODE){
  if(is("signalCheck")&&modemOn&&!signalCheck){signalRSSI=-1;csqTime=0;signalCheck=true;return true;}
  auto num=[&](const char*k){double x=field(o,k);return x>=0&&x<=3600&&int(x)==x?int(x):-1;};
  if(is("smsTarget")){
   double n=field(o,"number");
   if(!(n>=0&&n<=999999999&&n==int(n))||(n!=0&&!strchr("35789",'0'+int(n)/100000000)))return false;
   smsNumber=unsigned(n);alertPending=0;dirty=true;return true;
  }
  if(is("sound")&&num("on")>=0&&num("on")<=1){
   cfg.buzzer=num("on");if(!cfg.buzzer)beep=0;else silent=0;dirty=true;outputs();return true;
  }
  if(is("revoke")||is("grant"))return false;
  if(is("policy")&&(permit||now<armed)&&!pump.enabled&&!pump.duty&&!pump.lock){
   int extra=num("extraSec");if(extra<0||extra>3)return false;
   Policy p{num("pl"),num("pm"),num("ph"),num("start"),num("rest"),num("limit"),num("mask")};
   if(!p.valid()||p.limit>cfg.runSec)return false;
   if(nvs_set_u32(kv,"extra9",extra)!=ESP_OK||nvs_commit(kv)!=ESP_OK)return false;
   pump.policy=p;pump.extraSec=extra;dirty=true;armed=0;return true;
  }
  if(is("manual")&&permit&&sensor&&level>=1&&level==pump.prev&&now-pump.stable>=500&&ma>=0&&ma<40&&cfg.tuned()&&num("seconds")<=cfg.runSec){
   if(!pump.runManual(now,num("pwm"),num("seconds")))return false;
   armed=0;
   if(!saveMode(false,0)){pump.stop(1);return false;}
   return true;
  }
 }
 if(remote&&!(FIELD_MODE&&is("config")&&!pump.lock&&sensor&&level>=0&&ma>=0&&ma<40&&(permit||now<armed))&&!(FIELD_MODE&&((is("auto")&&(permit||now<armed))||(is("reset")&&now<armed&&ma<40))))return false;
 if(is("beep")){beep=now+900;return true;}
 if(is("lte")){if(pump.duty||pump.enabled)return false;modemOn=!modemOn;return true;}
 if(is("reset")&&!pump.duty&&(level>=0||R12_REAL_PUMP_TEST)&&ma>=0){if(FIELD_MODE&&!saveMode(false,0))return false;pump.lock=0;armed=0;return true;}
 if(is("config")&&!pump.enabled&&!pump.duty&&!pump.test){
  Config c;
  auto set=[&](auto&v,const char*k,float a,float b){auto x=field(o,k);if(!(x>=a&&x<=b))return false;v=x;return true;};
  if(!set(c.low,"low",-30,70)||!set(c.high,"high",-29,85)||c.low>=c.high||
    !set(c.rhLow,"rhLow",0,99)||!set(c.rhHigh,"rhHigh",1,100)||c.rhLow>=c.rhHigh||
    !set(c.delaySec,"delaySec",1,3600)||!set(c.offsetT,"offsetT",-5,5)||!set(c.offsetH,"offsetH",-15,15)||
    !set(c.minMA,"minMA",0,449)||!set(c.maxMA,"maxMA",0,450)||!set(c.runSec,"runSec",0,120)||
    !set(c.zeroMV,"zeroMV",0,200)||(!remote&&!set(c.buzzer,"buzzer",0,1)))return false;
  if(remote){
   if(!c.tuned()||c.runSec<pump.policy.limit||c.minMA>=40||c.zeroMV>40||c.maxMA>325)return false;
   c.buzzer=cfg.buzzer;
  }
  if((c.minMA||c.maxMA||c.runSec)&&!(R12_REAL_PUMP_TEST?c.realTestReady():c.tuned()))return false;
  if(c.offsetT!=cfg.offsetT||c.offsetH!=cfg.offsetH){ml.reset();hour.reset();five.reset();twenty.reset();thirty.reset();validPrediction=false;modelDirty=true;}
  cfg=c;dirty=true;realTestConfigured=R12_REAL_PUMP_TEST&&c.realTestReady();armed=0;return true;
 }
 if((now>=armed&&!(permit&&is("auto")))||pump.lock||pump.duty||pump.test||pump.enabled||ma<0)return false;
 if(is("auto")&&FIELD_MODE&&cfg.tuned()&&sensor&&level>=0&&ma<40&&permit&&saveMode(true,0)){pump.enabled=true;armed=0;return true;}
 if((is("test")||is("test50")||is("test100"))&&!FIELD_MODE&&ma<40){
  double requested=is("test")?field(o,"pwm"):(is("test50")?50:100);
  return pump.startTest(cfg,now,ma,requested,armed,R12_REAL_PUMP_TEST,realTestConfigured);
 }
 return false;
}
extern const char html[] asm("_binary_index_html_start");
static esp_err_t web(httpd_req_t *r){
 sockaddr_storage local{};socklen_t len=sizeof(local);
 const uint32_t ap=inet_addr("192.168.4.1");
 bool allowed=false;
 if(getsockname(httpd_req_to_sockfd(r),(sockaddr*)&local,&len)==0){
  if(local.ss_family==AF_INET)allowed=((sockaddr_in*)&local)->sin_addr.s_addr==ap;
#if CONFIG_LWIP_IPV6
  if(local.ss_family==AF_INET6){
   auto addr=((sockaddr_in6*)&local)->sin6_addr;
   allowed=IN6_IS_ADDR_V4MAPPED(&addr)&&!memcmp(&addr.s6_addr[12],&ap,4);
  }
#endif
 }
 if(!allowed)
  return httpd_resp_send_err(r,HTTPD_403_FORBIDDEN,"AP only");
 httpd_resp_set_hdr(r,"Cache-Control","no-store");
 httpd_resp_set_hdr(r,"X-Frame-Options","DENY");
 if(!strcmp(r->uri,"/"))return httpd_resp_sendstr(r,html);
 char token[40]{};
 if(httpd_req_get_hdr_value_str(r,"X-Key",token,sizeof token)||strcmp(token,key))
  return httpd_resp_send_err(r,HTTPD_401_UNAUTHORIZED,"key");
 httpd_resp_set_type(r,"application/json");
 if(r->method==HTTP_POST){
  char data[768]{};int n=0;
  if(r->content_len>=sizeof data)return httpd_resp_send_err(r,HTTPD_400_BAD_REQUEST,"size");
  while(n<(int)r->content_len){int a=httpd_req_recv(r,data+n,r->content_len-n);if(a<=0)return ESP_FAIL;n+=a;}
  auto o=cJSON_Parse(data);bool ok=o&&execute(o,false);cJSON_Delete(o);
  return httpd_resp_sendstr(r,ok?"{\"ok\":true}":"{\"ok\":false}");
 }
 char* data=snapshot();auto rc=httpd_resp_sendstr(r,data);free(data);return rc;
}
static void station(void*,esp_event_base_t base,int32_t id,void*){
 if(base==IP_EVENT){wifiUp=true;return;}
 if(id==WIFI_EVENT_STA_DISCONNECTED)wifiUp=false;
}
static void network(void*){
 int attempts=0,failures=0;int64_t retryWifi=0;
 esp_http_client_handle_t client=nullptr;
 bool mobile=false;
 int ntpLink=0;
 int64_t nextNtpRetry=0;
 const uint32_t boot=esp_random()|1u;
 uint32_t seq=0;
 auto release=[&](){if(client)esp_http_client_cleanup(client);client=nullptr;};
 auto alarmBits=[](){Guard guard;return alarms;};
 while(true){
  if(!wifiUp&&ms()>=retryWifi&&(*WIFI1||*WIFI2)){
   retryWifi=ms()+12000;
   bool second=*WIFI2&&(!*WIFI1||attempts++%2);
   wifi_config_t sta{};
   strlcpy((char*)sta.sta.ssid,second?WIFI2:WIFI1,sizeof sta.sta.ssid);
   strlcpy((char*)sta.sta.password,second?PASS2:PASS1,sizeof sta.sta.password);
   sta.sta.threshold.authmode=WIFI_AUTH_WPA2_PSK;
   esp_wifi_set_config(WIFI_IF_STA,&sta);esp_wifi_connect();
  }
  bool viaPPP=!wifiUp&&pppUp;
  if(mobile!=viaPPP || (!wifiUp&&!pppUp))release();
  mobile=viaPPP;
  const int link=wifiUp?1:pppUp?2:0;
  if(link&&time(nullptr)<1735689600&&(link!=ntpLink||ms()>=nextNtpRetry)){
   esp_netif_sntp_start();
   nextNtpRetry=ms()+30000;
  }
  ntpLink=link;
  const auto start=ms();
  int reported=alarmBits();
  if((wifiUp||pppUp)&&!strncmp(CLOUD_URL,"https://",8)&&strlen(DEVICE_KEY)>=32){
   if(time(nullptr)<1735689600){cloud=-2;if(wifiUp&&modemOn&&*APN&&++failures>=6){retryWifi=ms()+120000;esp_wifi_disconnect();failures=0;}delay(5000);continue;}
   esp_http_client_config_t opts{};opts.url=CLOUD_URL;opts.timeout_ms=8000;opts.crt_bundle_attach=esp_crt_bundle_attach;opts.disable_auto_redirect=true;
   if(!client)client=esp_http_client_init(&opts);
   bool uploaded=false;int offer=0;
   if(client){
    esp_http_client_set_method(client,HTTP_METHOD_POST);
    esp_http_client_set_header(client,"Content-Type","application/json");
    esp_http_client_set_header(client,"X-Key",DEVICE_KEY);
    auto sentAt=ms();char* data=snapshot(mobile,boot,++seq);int n=data?strlen(data):0;
    if(n&&esp_http_client_open(client,n)==ESP_OK&&esp_http_client_write(client,data,n)==n&&esp_http_client_fetch_headers(client)>=0&&esp_http_client_get_status_code(client)==200){
     char reply[512]{};
     int size=esp_http_client_read_response(client,reply,sizeof(reply)-1);
     if(size>0&&esp_http_client_is_complete_data_received(client)){
      auto obj=cJSON_Parse(reply);
      if(cJSON_IsObject(obj)&&cJSON_HasObjectItem(obj,"cmd")){
       auto id=field(obj,"id"),ttl=field(obj,"ttl");
       auto action=cJSON_GetStringValue(cJSON_GetObjectItemCaseSensitive(obj,"cmd"));
       if(action&&id>=1&&id<=2147483647){
        bool ok=(!strcmp(action,"stop")||!strcmp(action,"revoke")||(ttl>ms()-sentAt&&ttl<=30000))&&execute(obj,true);
        receipt=ok?int(id):-int(id);
       }else if(action&&(!strcmp(action,"stop")||!strcmp(action,"mute")))execute(obj,true);
       uploaded=true;
       auto v=cJSON_GetObjectItemCaseSensitive(obj,"ota");if(cJSON_IsNumber(v))offer=v->valueint;}
      cJSON_Delete(obj);
     }
    }
    free(data);if(!uploaded)release();
   }
   cloud=uploaded?1:-1;
   printf("R12 upload boot=%lu seq=%lu path=%s cloud=%d\n",(unsigned long)boot,(unsigned long)seq,mobile?"PPP":"WiFi",(int)cloud);
   if(cloud==1){failures=0;if(offer>firmware())release();updateAfterUpload(offer);}
   else if(wifiUp&&modemOn&&*APN&&++failures>=3){
    retryWifi=ms()+120000;esp_wifi_disconnect();failures=0;
   }
  }else cloud=0;
  const bool linked=wifiUp||pppUp;
  const int interval=mobile&&cloud==1?20000:10000;
  do {
   delay(500);
   if(linked!=(wifiUp||pppUp)||mobile!=(!wifiUp&&pppUp))break;
   if(ms()-start>=2000&&reported!=alarmBits())break;
  }while(ms()-start<interval);
 }
}
static void hardware(){
 for(auto pin:{GPIO_NUM_10,GPIO_NUM_11,GPIO_NUM_12,GPIO_NUM_15}){
  gpio_set_level(pin,0);gpio_set_direction(pin,GPIO_MODE_OUTPUT);
 }
 gpio_set_direction(GPIO_NUM_0,GPIO_MODE_INPUT);gpio_pullup_en(GPIO_NUM_0);
#if !R12_NET_CHECK
 ledc_timer_config_t timer{};timer.speed_mode=LEDC_LOW_SPEED_MODE;timer.duty_resolution=LEDC_TIMER_10_BIT;timer.freq_hz=1000;timer.clk_cfg=LEDC_AUTO_CLK;
 ESP_ERROR_CHECK(ledc_timer_config(&timer));
 ledc_channel_config_t ch{};ch.gpio_num=10;ch.speed_mode=timer.speed_mode;ch.channel=LEDC_CHANNEL_0;ch.timer_sel=LEDC_TIMER_0;
 ESP_ERROR_CHECK(ledc_channel_config(&ch));
#endif
 adc_oneshot_unit_init_cfg_t ac{};ac.unit_id=ADC_UNIT_1;ESP_ERROR_CHECK(adc_oneshot_new_unit(&ac,&adc));
 adc_oneshot_chan_cfg_t cc{};cc.atten=ADC_ATTEN_DB_12;cc.bitwidth=ADC_BITWIDTH_DEFAULT;
 for(int i=0;i<5;i++){
  ESP_ERROR_CHECK(adc_oneshot_config_channel(adc,channels[i],&cc));
  adc_cali_curve_fitting_config_t ca{};ca.unit_id=ADC_UNIT_1;ca.chan=channels[i];ca.atten=cc.atten;ca.bitwidth=cc.bitwidth;
  if(adc_cali_create_scheme_curve_fitting(&ca,&cal[i])!=ESP_OK)cal[i]=nullptr;
 }
 i2c_master_bus_config_t bc{};bc.i2c_port=I2C_NUM_0;bc.sda_io_num=GPIO_NUM_8;bc.scl_io_num=GPIO_NUM_9;bc.clk_source=I2C_CLK_SRC_DEFAULT;bc.glitch_ignore_cnt=7;
 ESP_ERROR_CHECK(i2c_new_master_bus(&bc,&bus));
 for(int i=0;i<2;i++){i2c_device_config_t d{};d.device_address=0x44+i;d.scl_speed_hz=100000;ESP_ERROR_CHECK(i2c_master_bus_add_device(bus,&d,&dev[i]));}
}
static void wifi(){
 ESP_ERROR_CHECK(esp_netif_init());ESP_ERROR_CHECK(esp_event_loop_create_default());esp_netif_create_default_wifi_ap();esp_netif_create_default_wifi_sta();
 wifi_init_config_t init=WIFI_INIT_CONFIG_DEFAULT();ESP_ERROR_CHECK(esp_wifi_init(&init));esp_wifi_set_storage(WIFI_STORAGE_RAM);
 ESP_ERROR_CHECK(esp_event_handler_register(IP_EVENT,IP_EVENT_STA_GOT_IP,station,nullptr));
 ESP_ERROR_CHECK(esp_event_handler_register(WIFI_EVENT,WIFI_EVENT_STA_DISCONNECTED,station,nullptr));
 ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_APSTA));
 
 uint8_t mac[6];esp_wifi_get_mac(WIFI_IF_AP,mac);snprintf(ssid,sizeof ssid,"R12-%02X%02X%02X",mac[3],mac[4],mac[5]);
 wifi_config_t ap{};strlcpy((char*)ap.ap.ssid,ssid,sizeof ap.ap.ssid);strlcpy((char*)ap.ap.password,key,sizeof ap.ap.password);
 ap.ap.authmode=WIFI_AUTH_WPA2_PSK;ap.ap.max_connection=3;ap.ap.channel=6;
 ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_AP,&ap));ESP_ERROR_CHECK(esp_wifi_start());
 esp_sntp_config_t ntp=ESP_NETIF_SNTP_DEFAULT_CONFIG_MULTIPLE(2, ESP_SNTP_SERVER_LIST("162.159.200.1", "pool.ntp.org"));ntp.start=false;esp_netif_sntp_init(&ntp);
 httpd_config_t hc=HTTPD_DEFAULT_CONFIG();hc.stack_size=9216;hc.max_open_sockets=4;hc.lru_purge_enable=true;
 httpd_handle_t server;ESP_ERROR_CHECK(httpd_start(&server,&hc));
 for(auto path:{"/","/api/state","/api/cmd"}){
  httpd_uri_t uri{};uri.uri=path;uri.method=!strcmp(path,"/api/cmd")?HTTP_POST:HTTP_GET;uri.handler=web;
  ESP_ERROR_CHECK(httpd_register_uri_handler(server,&uri));
 }
}
extern "C" void app_main(){
 for(auto pin:{GPIO_NUM_10,GPIO_NUM_11,GPIO_NUM_12,GPIO_NUM_15}){gpio_set_level(pin,0);gpio_set_direction(pin,GPIO_MODE_OUTPUT);}
 otaBoot();guard=xSemaphoreCreateMutex();ESP_ERROR_CHECK(nvs_flash_init());ESP_ERROR_CHECK(nvs_open("r12",NVS_READWRITE,&kv));
 if(FIELD_MODE){
  ESP_ERROR_CHECK(nvs_open("r12mode",NVS_READWRITE,&modeStore));
  auto err=nvs_get_u8(modeStore,"mode7",&savedMode);
  if(err!=ESP_ERR_NVS_NOT_FOUND)ESP_ERROR_CHECK(err);
  permit=savedMode&1;pump.lock=savedMode>>2;
  restoring=savedMode==3&&esp_reset_reason()==ESP_RST_POWERON;
 }
 uint32_t savedExtra=3;if(nvs_get_u32(kv,"extra9",&savedExtra)==ESP_OK&&savedExtra<=3)pump.extraSec=savedExtra;
 uint32_t savedPhone=0;
 if(FIELD_MODE&&nvs_get_u32(kv,"sms6",&savedPhone)==ESP_OK)smsNumber=savedPhone;
 size_t n=sizeof cfg;if(nvs_get_blob(kv,"cfg1",&cfg,&n)!=ESP_OK||n!=sizeof cfg)cfg=Config{};
 Policy p;size_t pn=sizeof p;
 if(nvs_get_blob(kv,"policy5",&p,&pn)==ESP_OK&&pn==sizeof p&&p.valid())pump.policy=p;
 else cfg.buzzer=false;
 if(FIELD_MODE&&!cfg.tuned()){cfg.minMA=30;cfg.maxMA=325;cfg.runSec=60;cfg.zeroMV=0;dirty=true;}
 n=sizeof five.m;if(nvs_get_blob(kv,"ml5",&five.m,&n)!=ESP_OK||n!=sizeof five.m)five.m=Model{};
 n=sizeof twenty.m;if(nvs_get_blob(kv,"ml20",&twenty.m,&n)!=ESP_OK||n!=sizeof twenty.m)twenty.m=Model{};
 n=sizeof thirty.m;if(nvs_get_blob(kv,"ml30",&thirty.m,&n)!=ESP_OK||n!=sizeof thirty.m)thirty.m=Model{};
 n=sizeof hour.m;if(nvs_get_blob(kv,"ml60",&hour.m,&n)!=ESP_OK||n!=sizeof hour.m)hour.m=Model{};
 n=sizeof ml.m;if(nvs_get_blob(kv,"ml1",&ml.m,&n)!=ESP_OK||n!=sizeof ml.m)ml.m=Model{};
 size_t size=sizeof key;
 if(nvs_get_str(kv,"ap",key,&size)!=ESP_OK){
  uint8_t bytes[12];bootloader_random_enable();esp_fill_random(bytes,sizeof bytes);bootloader_random_disable();
  for(int i=0;i<12;i++)snprintf(key+2*i,3,"%02x",bytes[i]);
  ESP_ERROR_CHECK(nvs_set_str(kv,"ap",key));ESP_ERROR_CHECK(nvs_commit(kv));
 }
 hardware();wifi();
 if(xTaskCreate(loopTask,"control",6144,nullptr,8,nullptr)!=pdPASS)abort();
 if(xTaskCreate(modemTask,"lte",6144,nullptr,5,nullptr)!=pdPASS)abort();
 if(xTaskCreate(network,"uplink",12288,nullptr,4,nullptr)!=pdPASS)abort();
 int counter=0;
 while(true){
#if R12_NET_CHECK
  {Guard g;printf("NET %lld wifi=%d ppp=%d radio=%d cloud=%d level=%d duty=%d alarm=%d valid=%d temp=%.3f rh=%.3f mv=%d,%d,%d mute=%d\n",(long long)ms(),(int)wifiUp.load(),(int)pppUp.load(),radioState.load(),cloud.load(),level,pump.duty,alarms,(int)sensor,temp,rh,mv[0],mv[1],mv[2],(int)std::max<int64_t>(0,(silent-ms())/1000));}
#endif
  if(counter++<5||(!gpio_get_level(GPIO_NUM_0)&&counter%2==0))printf("R12 Wi-Fi %s | key %s | http://192.168.4.1\n",ssid,key);
  bool writeCfg,writeMl;Config c;Model m,m60,m5,m20,m30;
  Policy saved;{Guard g;saved=pump.policy;writeCfg=dirty;writeMl=modelDirty;c=cfg;m=ml.m;m60=hour.m;m5=five.m;m20=twenty.m;m30=thirty.m;dirty=modelDirty=false;}
  if(writeCfg)ESP_ERROR_CHECK(nvs_set_u32(kv,"sms6",smsNumber.load()));
  if(writeCfg)ESP_ERROR_CHECK(nvs_set_blob(kv,"policy5",&saved,sizeof saved));
  if(writeCfg)ESP_ERROR_CHECK(nvs_set_blob(kv,"cfg1",&c,sizeof c));
  if(writeMl){ESP_ERROR_CHECK(nvs_set_blob(kv,"ml1",&m,sizeof m));ESP_ERROR_CHECK(nvs_set_blob(kv,"ml60",&m60,sizeof m60));ESP_ERROR_CHECK(nvs_set_blob(kv,"ml5",&m5,sizeof m5));ESP_ERROR_CHECK(nvs_set_blob(kv,"ml20",&m20,sizeof m20));ESP_ERROR_CHECK(nvs_set_blob(kv,"ml30",&m30,sizeof m30));}
  if(writeCfg||writeMl)ESP_ERROR_CHECK(nvs_commit(kv));
  delay(1500);
 }
}
