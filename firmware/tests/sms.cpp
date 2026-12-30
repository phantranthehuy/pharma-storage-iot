#include <atomic>
#include <algorithm>
#include <string>
#include <cstring>
#include <cassert>
#include <cstdio>
using nvs_handle_t=int;
enum {NVS_READWRITE, ESP_OK=0, ESP_ERR_NVS_NOT_FOUND=1,port=1};
static bool used=false;
static int mode=0,now=0,calls=0;
static char reply[768];static std::atomic<int> sendState{};
static std::string payload;
int nvs_open(const char*,int,int*){return 0;}
int nvs_get_u8(int,const char*,uint8_t*){return used?0:1;}
int nvs_set_u8(int,const char*,uint8_t){used=true;return 0;}
int nvs_commit(int){return 0;}
void nvs_close(int){}
#define PHONE "+00000000000"
int ms(){return now;}
int pdMS_TO_TICKS(int n){return n;}
bool at(const char *cmd,const char *expect="OK",int=0){
 ++calls;if(calls==1)assert(!strcmp(cmd,"AT+CMGF=1"));
 if(calls==2)assert(!strcmp(cmd,"AT+CSCS=\"GSM\""));
 if(calls==3){assert(strstr(cmd,PHONE)&&!strcmp(expect,">"));return mode!=1;}
 return true;
}
void send(const char* data){payload=data;}
int uart_read_bytes(int,char* p,int,int n){
 now+=n;const char* msg=mode==2?"ERROR":mode==3?"":now==100?"+CMGS: 1\r\n":"OK\r\n";
 memcpy(p,msg,strlen(msg));return strlen(msg);
}
#include "../monitor/sms.inc"
int main(){
 for(mode=0;mode<=3;mode++){
  used=false;calls=now=0;payload.clear();sendState=0;
  notifyPhone();notifyPhone();assert(calls==3);
  if(mode==1)assert(payload.empty());
  else assert(payload.back()==26&&payload.find("TEST 1712")!=std::string::npos);
  assert(sendState==(mode==0?1:-1));
 }
 puts("Mock only: split ACK, no prompt, ERROR, timeout and duplicate guard OK");
}
