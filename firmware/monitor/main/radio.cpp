#include "esp_event.h"
#include <algorithm>
#include "private.hpp"
#include "modem.hpp"
#include <cstring>
#include <cstdio>
#include "driver/uart.h"
#include "driver/gpio.h"
#include "esp_netif.h"
#include "esp_timer.h"
std::atomic<bool> wifiUp{},pppUp{},modemOn{MODEM_BOOT};
std::atomic<unsigned> csqTime{};
std::atomic<int> radioState{},signalRSSI{-1},sendState{},callState{},alertPending{};
static constexpr auto port=UART_NUM_1;
static void delay(int ms){vTaskDelay(pdMS_TO_TICKS(ms));}
static int64_t ms(){return esp_timer_get_time()/1000;}
static char reply[768];
static int rxBytes;
static void send(const char* s){uart_write_bytes(port,s,strlen(s));}
static bool at(const char* cmd,const char* expect="OK",int timeout=1800){
 uart_flush_input(port);
 send(cmd);send("\r");
 int n=0;rxBytes=0;reply[0]=0;auto end=ms()+timeout;
 while(ms()<end&&n<int(sizeof(reply))-1){
  n+=std::max(0,uart_read_bytes(port,reply+n,sizeof(reply)-n-1,pdMS_TO_TICKS(50)));
  reply[n]=0;rxBytes=n;
  if(strstr(reply,"ERROR")||strstr(reply,"NO CARRIER")||strstr(reply,"BUSY"))return false;
  if(strstr(reply,expect))return true;
 }
 return false;
}
static void notifyPhone(int flags){
 const char* number=PHONE;
 if(*number=='+')number++;
 if(strlen(number)<9||strlen(number)>15||strspn(number,"0123456789")!=strlen(number))return;
 char cmd[176];
 if(SMS_ENABLED){
  sendState=-1;
  snprintf(cmd,sizeof cmd,"AT+CMGS=\"%s\"",PHONE);
  if(at("AT+CMGF=1")&&at("AT+CSCS=\"GSM\"")&&at(cmd,">",4000)){
   snprintf(cmd,sizeof cmd,"R12 %s%s%s%s%s%sCheck dashboard.\032",flags&1?"SHT ":"",flags&2?"FLOAT ":"",flags&4?"HIGH WATER ":"",flags&8?"PUMP ":"",flags&16?"TEMP ":"",flags&32?"RH ":"");
   if(at(cmd,"+CMGS:",30000))sendState=1;
  }
 }
 if(true&&(flags&12)){
  snprintf(cmd,sizeof cmd,"ATD%s;",PHONE);
  at("AT+CMEE=1");
  snprintf(cmd,sizeof cmd,"ATD%s%s;",PHONE[0]=='0'?"+84":"",PHONE[0]=='0'?PHONE+1:PHONE);
  printf("TEST DIAL %lld\n",ms());
  callState=at(cmd,"OK",8000)?1:-1;
  printf("TEST DIAL_ACK %lld result=%d\n",ms(),callState.load());
  if(callState!=1){
   int code=-1;auto err=strstr(reply,"+CME ERROR:");
   if(err)sscanf(err,"+CME ERROR: %d",&code);
   printf("TEST FAILURE cme=%d error=%d carrier=%d busy=%d\n",code,!!strstr(reply,"ERROR"),!!strstr(reply,"NO CARRIER"),!!strstr(reply,"BUSY"));
   if(at("AT+CEER")){
    auto e=strstr(reply,"+CEER:");int id=-1,cause=-1;
    if(e)sscanf(e,"+CEER: %d,%d",&id,&cause);
    printf("TEST CEER id=%d cause=%d\n",id,cause);
   }
  }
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
  }
  bool done=at("ATH")||at("AT+CHUP");printf("TEST HANGUP %lld ok=%d\n",ms(),done);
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
 // The modem is still off and the UART pins have not been routed.
 ESP_ERROR_CHECK(uart_set_loop_back(port,true));
 uart_flush_input(port);
 constexpr char pattern[]="R12-UART1-012345";
 char echo[sizeof(pattern)]{};
 int sent=uart_write_bytes(port,pattern,sizeof(pattern)-1);
 int received=uart_read_bytes(port,echo,sizeof(pattern)-1,pdMS_TO_TICKS(300));
 ESP_ERROR_CHECK(uart_set_loop_back(port,false));
 uart_flush_input(port);
 printf("TEST LOOPBACK sent=%d read=%d match=%d\n",sent,received,
     received==sizeof(pattern)-1&&!memcmp(echo,pattern,sizeof(pattern)-1));
 esp_netif_driver_ifconfig_t drv{};drv.handle=&uc;drv.transmit=tx;
 esp_netif_config_t net=ESP_NETIF_DEFAULT_PPP();net.driver=&drv;
 auto ppp=esp_netif_new(&net);
 ESP_ERROR_CHECK(esp_event_handler_register(IP_EVENT,ESP_EVENT_ANY_ID,ipEvent,nullptr));
 int64_t lastDial=-60000;
 while(true){
  while(!modemOn){radioState=0;signalRSSI=-1;delay(250);}
  gpio_set_level(GPIO_NUM_12,1);radioState=1;delay(4500);
  ESP_ERROR_CHECK(uart_set_pin(port,17,18,UART_PIN_NO_CHANGE,UART_PIN_NO_CHANGE));
  ESP_ERROR_CHECK(gpio_input_enable(GPIO_NUM_17));
  int high=0;
  for(int k=0;k<100;k++){high+=gpio_get_level(GPIO_NUM_18);delay(10);}
  printf("TEST IDLE tx=%d rx_high=%d samples=100\n",gpio_get_level(GPIO_NUM_17),high);
  bool found=false;
  for(int baud:{115200,9600,57600,38400,19200,230400,115200}){
   uart_set_baudrate(port,baud);
   for(int i=0;i<2&&!found;i++){
    found=at("AT","OK",1150);
    printf("TEST UART %d ok=%d bytes=%u rx=%d\n",baud,found,(unsigned)rxBytes,gpio_get_level(GPIO_NUM_18));
   }
   if(found)break;
  }
  if(!found){
   gpio_reset_pin(GPIO_NUM_17);gpio_reset_pin(GPIO_NUM_18);gpio_set_level(GPIO_NUM_12,0);
   delay(6000);gpio_set_level(GPIO_NUM_12,1);delay(9000);
   ESP_ERROR_CHECK(uart_set_pin(port,17,18,UART_PIN_NO_CHANGE,UART_PIN_NO_CHANGE));
  }
  while(modemOn){
   if(!at("AT")){radioState=-1;printf("TEST AT timeout bytes=%u rx=%d\n",(unsigned)rxBytes,gpio_get_level(GPIO_NUM_18));delay(3200);continue;}
   at("ATE0");
   bool ready=at("AT+CPIN?")&&strstr(reply,"READY");
   printf("TEST SIM ready=%d bytes=%d\n",ready,rxBytes);
   if(!ready){radioState=-2;delay(3000);continue;}
   int r=99,reg=0;
   if(at("AT+CSQ")){auto p=strstr(reply,"+CSQ:");if(p)sscanf(p,"+CSQ: %d",&r);}
   printf("TEST CSQ parsed=%d bytes=%d\n",r,rxBytes);
   signalRSSI=r>=0&&r<=31?r:-1;csqTime=ms()/1000;
   if(at("AT+CEREG?")){auto p=strstr(reply,"+CEREG:");if(p)sscanf(p,"+CEREG: %*d,%d",&reg);}
   printf("TEST CEREG parsed=%d bytes=%d\n",reg,rxBytes);
   if(reg!=1&&reg!=5){radioState=2;delay(2000);continue;}
   static bool info=false;
   if(!info){
    info=true;
    for(auto q:{"AT+CREG?","AT+VOLTESETTING?","AT+CAVIMS?","AT+CLCC","AT+CLCC=?","AT+CEER","AT+CGMM"}){
     bool ok=at(q);int x=-1,y=-1;auto p=strchr(reply,':');
     if(p&&ok)sscanf(p+1,"%d,%d",&x,&y);
     printf("TEST VOICE %s ok=%d a=%d b=%d model7680=%d\n",q,ok,x,y,!!strstr(reply,"7680"));
    }
   }
   radioState=3;
   int alarm=alertPending.exchange(0);
   if(alarm==4)notifyPhone(alarm);
   if(false&&ppp&&!wifiUp&&ms()-lastDial>45000&&modemOn){
    lastDial=ms();
    if(at("ATD*99***1#","CONNECT",15000)){
     radioState=4;esp_netif_action_start(ppp,nullptr,0,nullptr);
     uint8_t buf[768];bool had=false;
     while(modemOn&&!wifiUp&&!alertPending){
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