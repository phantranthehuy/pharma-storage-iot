#include "nvs.h"
static void notifyPhone(){
 nvs_handle_t nv;
 if(nvs_open("r12",NVS_READWRITE,&nv)!=ESP_OK)return;
 uint8_t sent=0;
 auto rc=nvs_get_u8(nv,"demo1712",&sent);
 if(rc!=ESP_ERR_NVS_NOT_FOUND || nvs_set_u8(nv,"demo1712",1)!=ESP_OK || nvs_commit(nv)!=ESP_OK){nvs_close(nv);return;}
 nvs_close(nv);
 sendState=-1;
 if(at("AT+CMGF=1")&&at("AT+CSCS=\"GSM\"")&&at("AT+CMGS=\"" PHONE "\" ",">",5000)){
  send("R12 Lite TEST 1712: Gia lap nhiet do 31 C vuot nguong 30 C. Khong co su co thuc te.\032");
  int n=0;auto end=ms()+40000;
  while(ms()<end&&n<760){
   n+=std::max(0,uart_read_bytes(port,reply+n,760-n,pdMS_TO_TICKS(100)));reply[n]=0;
   if(strstr(reply,"ERROR"))break;
   if(strstr(reply,"+CMGS:")&&strstr(reply,"OK")){sendState=1;break;}
  }
 }
 printf("TEST SMS status=%d\n",sendState.load());
}
