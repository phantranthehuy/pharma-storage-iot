#include "driver/uart.h"
#include "driver/gpio.h"
#include "esp_timer.h"
#include "nvs_flash.h"
#include "nvs.h"
#include <cstdio>
#include <cstring>
#include "../.private/voice_target.hpp"
static char buf[1024];
static void waitms(int t){vTaskDelay(pdMS_TO_TICKS(t));}
static bool query(const char* q,int timeout=1800){
 uart_flush_input(UART_NUM_1);
 uart_write_bytes(UART_NUM_1,q,strlen(q));uart_write_bytes(UART_NUM_1,"\r",1);
 int n=0;auto until=esp_timer_get_time()+timeout*1000;
 buf[0]=0;
 while(esp_timer_get_time()<until&&n<1023){
  int k=uart_read_bytes(UART_NUM_1,buf+n,1023-n,pdMS_TO_TICKS(100));
  if(k>0)n+=k;
  buf[n]=0;
  if(strstr(buf,"OK\r")||strstr(buf,"ERROR")||strstr(buf,"NO CARRIER"))break;
 }
 printf("PROBE %s %s\n",strncmp(q,"ATD",3)?q:"dial",buf);
 return strstr(buf,"OK")!=nullptr;
}
extern "C" void app_main(){
 for(int pin=10;pin<=12;pin++){
  gpio_set_level((gpio_num_t)pin,0);gpio_set_direction((gpio_num_t)pin,GPIO_MODE_OUTPUT);
 }
 ESP_ERROR_CHECK(nvs_flash_init());nvs_handle_t h;
 ESP_ERROR_CHECK(nvs_open("probe",NVS_READWRITE,&h));uint8_t done=0;
 if(nvs_get_u8(h,PROBE_ID,&done)!=ESP_ERR_NVS_NOT_FOUND)return;
 uart_config_t u{};u.baud_rate=115200;u.data_bits=UART_DATA_8_BITS;u.stop_bits=UART_STOP_BITS_1;u.source_clk=UART_SCLK_DEFAULT;
 ESP_ERROR_CHECK(uart_param_config(UART_NUM_1,&u));ESP_ERROR_CHECK(uart_driver_install(UART_NUM_1,4096,0,0,nullptr,0));
 uart_set_pin(UART_NUM_1,17,18,-1,-1);waitms(3000);gpio_set_level(GPIO_NUM_12,1);waitms(6000);
 for(int i=0;i<20&&!query("AT");i++)waitms(500);
 if(!query("ATE0"))return;
 query("AT+CMEE=2");query("AT+CGMM");query("AT+CGMR");query("AT+CPIN?");
 bool reg=false;
 for(int i=0;i<30;i++){if(query("AT+CEREG?")&&(strstr(buf,",1")||strstr(buf,",5"))){reg=true;break;}waitms(1000);}
 if(!reg)return;
 waitms(8000);
 const char* qs[]={"AT+COPS?","AT+CREG?","AT+CSQ","AT+CIREG?","AT+CAVIMS?","AT+VOLTESETTING?","AT+CLCC","AT+CHUP=?","AT+FCLASS?","AT+CLIP?"};
 for(auto q:qs)query(q);
 ESP_ERROR_CHECK(nvs_set_u8(h,PROBE_ID,1));ESP_ERROR_CHECK(nvs_commit(h));
 auto start=esp_timer_get_time();
 if(query("ATD" PROBE_TARGET ";",5000)){
  while(esp_timer_get_time()-start<18000000){query("AT+CLCC",700);waitms(600);}
 }else query("AT+CEER");
 if(!query("ATH"))query("AT+CHUP");
 query("AT+CLCC");gpio_set_level(GPIO_NUM_12,0);puts("PROBE DONE");
}
