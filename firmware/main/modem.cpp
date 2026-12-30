#include "esp_event.h"
#include <algorithm>
#include "settings.hpp"
#include "modem.hpp"
#include <cstring>
#include <cstdio>
#include "driver/uart.h"
#include "driver/gpio.h"
#include "esp_netif.h"
#include "esp_timer.h"
std::atomic<bool> wifiUp{},pppUp{},modemOn{MODEM_BOOT};
std::atomic<unsigned> csqTime{};
std::atomic<bool> signalCheck{};
std::atomic<int> alertDetail{};
std::atomic<int> radioState{},signalRSSI{-1},sendState{},callState{},alertPending{};
static constexpr auto port=UART_NUM_1;
static void delay(int ms){vTaskDelay(pdMS_TO_TICKS(ms));}
static int64_t ms(){return esp_timer_get_time()/1000;}
static char reply[768];
static void send(const char* s){uart_write_bytes(port,s,strlen(s));}
static bool at(const char* cmd,const char* expect="OK",int timeout=1800){
 uart_flush_input(port);
 send(cmd);send("\r");
 int n=0;reply[0]=0;auto end=ms()+timeout;
 while(ms()<end&&n<int(sizeof(reply))-1){
  n+=std::max(0,uart_read_bytes(port,reply+n,sizeof(reply)-n-1,pdMS_TO_TICKS(50)));
  reply[n]=0;
  if(strstr(reply,"ERROR")||strstr(reply,"NO CARRIER")||strstr(reply,"BUSY"))return false;
  if(strstr(reply,expect))return true;
 }
 return false;
}
std::atomic<unsigned> smsNumber{};
static void notifyPhone(int flags){
 unsigned dest=smsNumber.load();
 char mobile[20];snprintf(mobile,sizeof mobile,"+84%09u",dest);
 const char* number=dest?mobile:PHONE;
 if(*number=='+')number++;
 if(strlen(number)<9||strlen(number)>15||strspn(number,"0123456789")!=strlen(number))return;
 char cmd[176];
 if(SMS_ENABLED||dest){
  sendState=-1;
  snprintf(cmd,sizeof cmd,"AT+CMGS=\"%s\"",dest?mobile:PHONE);
  if(at("AT+CMGF=1")&&at("AT+CSCS=\"GSM\"")&&at(cmd,">",4000)){
   int info=alertDetail.load(),v=info%1000;
   char detail[80]{};
   if(flags&8){
    switch(info/1000){
     case 1: snprintf(detail,sizeof detail,"Bom dung va khoa. Kiem tra phao, cam bien va cau hinh.");break;
     case 2: snprintf(detail,sizeof detail,"Bom dung va khoa: dong vuot %d mA. Kiem tra ket bom va day dan.",v);break;
     case 3: snprintf(detail,sizeof detail,"Bom dung va khoa sau %d giay. Kiem tra nuoc vao, ong xa va phao.",v);break;
     case 4: snprintf(detail,sizeof detail,"Bom dung va khoa: dong duoi %d mA. Kiem tra nguon va muc nuoc.",v);break;
     default: snprintf(detail,sizeof detail,"Loi do dong bom. Kiem tra mach do.");
    }
   }else if(flags&64)snprintf(detail,sizeof detail,"Bom van chay sau %d giay. Kiem tra nuoc vao, ong xa va phao.",v);
   snprintf(cmd,sizeof cmd,"He thong quan ly kho duoc lieu: %s%s%s%s%s%s\032",flags&4?"Nuoc cao. ":"",detail,flags&1?" Loi SHT30.":"",flags&2?" Loi phao.":"",flags&16?" Nhiet do.":"",flags&32?" Do am.":"");
   if(at(cmd,"+CMGS:",30000))sendState=1;
  }
 }
 if(CALL_ENABLED&&(flags&12)){
  snprintf(cmd,sizeof cmd,"ATD%s;",PHONE);
  callState=at(cmd,"OK",8000)?1:-1;
  if(callState==1)delay(20000);
  if(!at("ATH"))at("AT+CHUP");
 }
}
static esp_err_t tx(void*,void* b,size_t n){return uart_write_bytes(port,b,n)==(int)n?ESP_OK:ESP_FAIL;}
static void ipEvent(void*,esp_event_base_t,int32_t id,void*){
 if(id==IP_EVENT_PPP_GOT_IP)pppUp=true;
 if(id==IP_EVENT_PPP_LOST_IP)pppUp=false;
}
void modemTask(void*){
 uart_config_t uc{};uc.baud_rate=115200;uc.data_bits=UART_DATA_8_BITS;uc.parity=UART_PARITY_DISABLE;uc.stop_bits=UART_STOP_BITS_1;uc.source_clk=UART_SCLK_DEFAULT;
 ESP_ERROR_CHECK(uart_param_config(port,&uc));
 ESP_ERROR_CHECK(uart_driver_install(port,8192,4096,0,nullptr,0));
 esp_netif_driver_ifconfig_t drv{};drv.handle=&uc;drv.transmit=tx;
 esp_netif_config_t net=ESP_NETIF_DEFAULT_PPP();net.driver=&drv;
 auto ppp=esp_netif_new(&net);
 ESP_ERROR_CHECK(esp_event_handler_register(IP_EVENT,ESP_EVENT_ANY_ID,ipEvent,nullptr));
 int64_t lastDial=-60000;
 while(true){
  while(!modemOn){radioState=0;signalRSSI=-1;delay(250);}
  gpio_set_level(GPIO_NUM_12,1);radioState=1;delay(4500);
  uart_set_pin(port,17,18,UART_PIN_NO_CHANGE,UART_PIN_NO_CHANGE);
  while(modemOn){
   if(!at("AT")){radioState=-1;delay(1200);continue;}
   at("ATE0");
   if(!at("AT+CPIN?")||!strstr(reply,"READY")){radioState=-2;delay(3000);continue;}
   int r=99,reg=0;
   if(at("AT+CSQ")){auto p=strstr(reply,"+CSQ:");if(p)sscanf(p,"+CSQ: %d",&r);}
   signalRSSI=r>=0&&r<=31?r:-1;csqTime=ms()/1000;signalCheck=false;
   if(at("AT+CEREG?")){auto p=strstr(reply,"+CEREG:");if(p)sscanf(p,"+CEREG: %*d,%d",&reg);}
   if(reg!=1&&reg!=5){radioState=2;delay(2000);continue;}
   radioState=3;
#if R12_NET_CHECK
   static bool checked=false;
   if(!checked){
    checked=true;
    for(const char* q:{"AT+CGMM","AT+CGMR","AT+CREG?","AT+CEREG?","AT+CAVIMS?","AT+VOLTESETTING?","AT+CLCC=?","AT+CLCC","AT+CHUP=?","AT+CEER","AT+CLIP?","AT+COLP?","AT+CVHU?","AT+CMUT?","AT+CIREG?"}){
     bool ok=at(q);
     char info[96]={};
     if(ok && (strstr(q,"CGM")||strstr(q,"IMS")||strstr(q,"VOLTE")||strstr(q,"CIREG")))
      sscanf(reply," %95[^\r\n]",info);
     printf("VOICE %s ok=%d error=%d %s\n",q,(int)ok,(int)(strstr(reply,"ERROR")!=nullptr),info);
    }
   }
#endif
   int alarm=alertPending.exchange(0);
   if(alarm)notifyPhone(alarm);
   if(ppp&&*APN&&!wifiUp&&ms()-lastDial>45000&&modemOn){
    lastDial=ms();char cmd[120];
    snprintf(cmd,sizeof cmd,"AT+CGDCONT=1,\"IP\",\"%s\"",APN);
    if(at(cmd)&&at("ATD*99***1#","CONNECT",15000)){
     radioState=4;esp_netif_action_start(ppp,nullptr,0,nullptr);
     uint8_t buf[768];bool had=false;
     while(modemOn&&!wifiUp&&!alertPending&&!signalCheck){
      int n=uart_read_bytes(port,buf,sizeof buf,pdMS_TO_TICKS(50));
      if(n>0)esp_netif_receive(ppp,buf,n,nullptr);
      if(pppUp){had=true;radioState=5;}
      else if(had||ms()-lastDial>42000)break;
     }
     esp_netif_action_stop(ppp,nullptr,0,nullptr);
     for(int i=0;i<40;i++){
      int n=uart_read_bytes(port,buf,sizeof buf,pdMS_TO_TICKS(50));
      if(n>0)esp_netif_receive(ppp,buf,n,nullptr);
     }
     pppUp=false;
     if(!at("AT")){delay(1200);send("+++");delay(1300);at("ATH");}
    }
   }
   delay(1500);
  }
  uart_wait_tx_done(port,pdMS_TO_TICKS(200));gpio_reset_pin(GPIO_NUM_17);gpio_reset_pin(GPIO_NUM_18);
  gpio_set_level(GPIO_NUM_12,0);delay(4000);
 }
}
