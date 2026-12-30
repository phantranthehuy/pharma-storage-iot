#include "core.hpp"
#include "private.hpp"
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
static nvs_handle_t kv;

static int mv[5]={-1,-1,-1,-1,-1},level=-1,ma=-1,alarms=0;
static int64_t armed=0,silent=0;
static float temp=0,rh=0;
static bool sensor=false,validPrediction=false,realTestConfigured=false;
static char key[25],ssid[24];
static std::atomic<int> cloud{};
static unsigned seq=0,errors=0;
static i2c_master_bus_handle_t bus;
static i2c_master_dev_handle_t dev[2];
static int addr=0;
static bool sht(float& t,float& h){
 uint8_t cmd[]={0x24,0},b[6];
 for(auto d:dev){
  if(i2c_master_transmit(d,cmd,2,30)!=ESP_OK)continue;
  delay(20);
  if(i2c_master_receive(d,b,6,30)!=ESP_OK||crc8(b)!=b[2]||crc8(b+3)!=b[5])continue;
  addr=d==dev[0]?68:69;t=-45+175.f*(256*b[0]+b[1])/65535;h=100.f*(256*b[3]+b[4])/65535;return true;
 }
 return false;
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
static char* snapshot(bool compact=false,uint32_t boot=0,uint32_t seq=0){
 wifi_ap_record_t ap{};
 bool associated=wifiUp&&esp_wifi_sta_get_ap_info(&ap)==ESP_OK;
 auto o=cJSON_CreateObject();
 {
 Guard g;
 auto put=[&](const char*k,double v){number(o,k,v);};
 if(boot){put("boot",boot);put("seq",seq);}
 put("monitor",1);put("seq",::seq);put("errors",errors);put("up",ms()/1000);put("valid",sensor);put("t",temp);put("h",rh);put("level",level);put("ma",ma);put("harness",1);
 cJSON_AddItemToObject(o,"mv",cJSON_CreateIntArray(mv,5));
 put("duty",pump.duty);put("auto",pump.enabled);put("test",pump.test);put("lock",pump.lock);put("alarm",alarms);
 put("arm",std::max<int64_t>(0,(armed-ms())/1000));put("mute",std::max<int64_t>(0,(silent-ms())/1000));
 put("realBench",R12_REAL_PUMP_TEST);put("realReady",realTestConfigured);put("field",FIELD_MODE);put("wifi",wifiUp.load());put("ppp",pppUp.load());put("radio",radioState.load());put("rssi",associated?ap.rssi:0);
 put("csq",modemOn&&unsigned(ms()/1000)-csqTime.load()<=30?signalRSSI.load():-1);put("lte",modemOn.load());put("cloud",cloud.load());
 put("sms",sendState.load());put("call",callState.load());put("smsEnabled",SMS_ENABLED);put("callEnabled",CALL_ENABLED);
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
extern const char html[] asm("_binary_index_html_start");
static esp_err_t web(httpd_req_t *r){
 if(r->method!=HTTP_GET)return httpd_resp_send_err(r,HTTPD_403_FORBIDDEN,"read only");
 httpd_resp_set_hdr(r,"Cache-Control","no-store");
 httpd_resp_set_hdr(r,"X-Frame-Options","DENY");
 if(!strcmp(r->uri,"/"))return httpd_resp_sendstr(r,html);
 char token[40]{};
 if(httpd_req_get_hdr_value_str(r,"X-Key",token,sizeof token)||strcmp(token,READKEY))
  return httpd_resp_send_err(r,HTTPD_401_UNAUTHORIZED,"key");
 httpd_resp_set_type(r,"application/json");
 char* data=snapshot();auto rc=httpd_resp_sendstr(r,data);free(data);return rc;
}
static void station(void*,esp_event_base_t base,int32_t id,void*){
 if(base==IP_EVENT){wifiUp=true;return;}
 if(id==WIFI_EVENT_STA_DISCONNECTED)wifiUp=false;
}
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
static void hardware(){
 for(auto pin:{GPIO_NUM_10,GPIO_NUM_11,GPIO_NUM_12,GPIO_NUM_15}){
  gpio_set_level(pin,0);gpio_set_direction(pin,GPIO_MODE_OUTPUT);
 }
 gpio_set_direction(GPIO_NUM_0,GPIO_MODE_INPUT);gpio_pullup_en(GPIO_NUM_0);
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
 esp_sntp_config_t ntp=ESP_NETIF_SNTP_DEFAULT_CONFIG("pool.ntp.org");esp_netif_sntp_init(&ntp);
 httpd_config_t hc=HTTPD_DEFAULT_CONFIG();hc.stack_size=9216;hc.max_open_sockets=4;hc.lru_purge_enable=true;
 httpd_handle_t server;ESP_ERROR_CHECK(httpd_start(&server,&hc));
 for(auto path:{"/","/api/state"}){
  httpd_uri_t uri{};uri.uri=path;uri.method=!strcmp(path,"/api/cmd")?HTTP_POST:HTTP_GET;uri.handler=web;
  ESP_ERROR_CHECK(httpd_register_uri_handler(server,&uri));
 }
}
extern "C" void app_main(){
 for(auto pin:{GPIO_NUM_10,GPIO_NUM_11,GPIO_NUM_12,GPIO_NUM_15}){gpio_set_level(pin,0);gpio_set_direction(pin,GPIO_MODE_OUTPUT);}
 guard=xSemaphoreCreateMutex();ESP_ERROR_CHECK(nvs_flash_init());ESP_ERROR_CHECK(nvs_open("r12",NVS_READWRITE,&kv));
 size_t size=sizeof key;
 if(nvs_get_str(kv,"ap",key,&size)!=ESP_OK){
  uint8_t bytes[12];bootloader_random_enable();esp_fill_random(bytes,sizeof bytes);bootloader_random_disable();
  for(int i=0;i<12;i++)snprintf(key+2*i,3,"%02x",bytes[i]);
  ESP_ERROR_CHECK(nvs_set_str(kv,"ap",key));ESP_ERROR_CHECK(nvs_commit(kv));
 }
 hardware();wifi();
 if(xTaskCreate(modemTask,"lte",8192,nullptr,5,nullptr)!=pdPASS)abort();
 xTaskCreate([](void*){
  int64_t next=60000;
  int64_t hot=0,humid=0;
  TickType_t tick=xTaskGetTickCount();
  while(true){
   float t=0,h=0;bool ok=sht(t,h);
   {Guard g;sensor=ok;if(ok){temp=t;rh=h;}else ++errors;
    ++seq;
    if(!ok|| (t>=cfg.low&&t<=cfg.high))hot=0;else if(!hot)hot=ms();
    if(!ok|| (h>=cfg.rhLow&&h<=cfg.rhHigh))humid=0;else if(!humid)humid=ms();
    alarms=(!ok?1:0)|(hot&&ms()-hot>=60000?16:0)|(humid&&ms()-humid>=60000?32:0);
    if(ms()>=next){next+=60000;
     auto learn=[&](auto &p){p.minute(temp,rh,-1,false,ok);};
     learn(five);learn(ml);learn(twenty);learn(thirty);learn(hour);learnedAt=ms();validPrediction=ok;
    }}
   printf("SAMPLE %lld %u %d %d %.3f %.3f %u %d %d %d %d %d %d\n",ms(),seq,ok,addr,t,h,errors,int(wifiUp.load()),int(pppUp.load()),radioState.load(),signalRSSI.load(),sendState.load(),five.m.t.n);
   vTaskDelayUntil(&tick,pdMS_TO_TICKS(2000));
  }
 },"sensor",6144,nullptr,6,nullptr);
 wifi_config_t sta{};strlcpy((char*)sta.sta.ssid,WIFI1,sizeof sta.sta.ssid);
 strlcpy((char*)sta.sta.password,PASS1,sizeof sta.sta.password);
 sta.sta.threshold.authmode=WIFI_AUTH_WPA2_PSK;
 ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA,&sta));
 int64_t resume=0,retry=0;bool shown=false;
 while(true){
  int c=getchar();if(c==EOF)clearerr(stdin);
  if(c=='X')modemOn=false;
  static int64_t lastSend=-900000,lastCritical=-900000,alarmsSince=0,expiry=0,nextLog=0;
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
   if(!alarms){alarmsSince=0;alertPending=0;}
   else{
    if(!alarmsSince)alarmsSince=now;
    if(now-alarmsSince>=5000&&modemOn&&(SMS_ENABLED||true)&&
       (now-lastSend>=900000||((alarms&12)&&now-lastCritical>=900000))){
      alertPending=alarms;lastSend=now;if(alarms&12)lastCritical=now;
    }
   }
   if(lastSend==now){queued=true;printf("TEST FLOOD %lld\n",now);}
  }
  if(l!=prior||now>=nextLog){
   printf("TEST LEVEL %lld level=%d armed=%d queued=%d pump=0\n",now,l,int(expiry>now&&!queued),int(queued));
   prior=l;nextLog=now+1000;
  }
  if(!wifiUp){shown=false;if(ms()>=resume&&ms()>=retry){esp_wifi_connect();retry=ms()+12000;}}
  if(wifiUp&&!shown){esp_netif_ip_info_t ip{};esp_netif_get_ip_info(esp_netif_get_handle_from_ifkey("WIFI_STA_DEF"),&ip);printf("TEST STA " IPSTR "\n",IP2STR(&ip.ip));shown=true;}
  delay(100);
 }
}
