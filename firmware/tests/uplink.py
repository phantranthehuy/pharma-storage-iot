"""Drive the actual network task in a C++ harness with simulated interfaces/clock."""
from pathlib import Path
import tempfile,subprocess
src=Path('main/main.cpp').read_text()
task=src[src.index('static void network('):src.index('static void hardware()')]
pre=r'''
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cassert>
#include <ctime>
#include <cstdint>
#include <vector>
#include <string>
#define WIFI1 ""
#define WIFI2 ""
#define PASS1 ""
#define PASS2 ""
#define CLOUD_URL "https://example.invalid/ingest"
#define DEVICE_KEY "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
#define APN "example"
constexpr int WIFI_AUTH_WPA2_PSK=0,WIFI_IF_STA=0,HTTP_METHOD_POST=0,ESP_OK=0,esp_crt_bundle_attach=0;
struct wifi_config_t {struct {char ssid[33],password[65];struct{int authmode;} threshold;} sta;};
#ifndef __APPLE__
void strlcpy(char*o,const char*s,size_t n){snprintf(o,n,"%s",s);}
#endif
void esp_wifi_set_config(int,wifi_config_t*){}
struct Guard{};
int64_t tick=0;int64_t ms(){return tick;}
int alarms=0,cloud=0,init=0,closed=0,disc=0,mode=0,status=200;
bool wifiUp=true,pppUp=false,modemOn=true,complete=true,valid=true;
int esp_netif_sntp_start(){return 0;}
void esp_wifi_connect(){}
void esp_wifi_disconnect(){disc++;wifiUp=false;}
struct Done{};
void delay(int ms){
 tick+=ms;
 if(mode==0){
  if(tick==12000){wifiUp=false;pppUp=true;}
  if(tick==39000){wifiUp=true;pppUp=false;}
  if(tick==45000)alarms=16;
  if(tick>=50000)throw Done{};
 }else if(mode==1){
  status=503;
  if(disc)throw Done{};
 }else if(mode==2){
  complete=tick>=10000;
  valid=tick>=20000;
  if(tick==25000)throw Done{};
 }else{
  if(tick==4000)wifiUp=true;
  if(tick>=5000)throw Done{};
 }
}
using esp_http_client_handle_t=int*;
struct esp_http_client_config_t{const char*url;int timeout_ms,crt_bundle_attach;bool disable_auto_redirect;};
int* esp_http_client_init(esp_http_client_config_t*){return new int(++init);}
void esp_http_client_cleanup(int*p){delete p;closed++;}
void esp_http_client_set_method(int*,int){}
void esp_http_client_set_header(int*,const char*,const char*){}
std::vector<int> times,conns;
uint32_t esp_random(){return 100;}
char* snapshot(bool compact,uint32_t boot,uint32_t seq){assert(boot==101&&seq==times.size()+1);assert(compact==(!wifiUp&&pppUp));return strdup("{}");}
int esp_http_client_open(int*p,int){times.push_back(tick);conns.push_back(*p);return 0;}
int esp_http_client_write(int*,const char*,int n){return n;}
int esp_http_client_fetch_headers(int*){return 10;}
int esp_http_client_get_status_code(int*){return status;}
int esp_http_client_read_response(int*,char*,int){return 10;}
bool esp_http_client_is_complete_data_received(int*){return complete;}
struct Item{int valueint;};
Item* cJSON_GetObjectItemCaseSensitive(int,const char*){return nullptr;}
bool cJSON_IsNumber(Item*){return false;}
int firmware(){return 1;}
void updateAfterUpload(int){}
int cJSON_Parse(char*){return 1;}
bool cJSON_IsObject(int){return valid;}
bool cJSON_HasObjectItem(int,const char*){return valid;}
void execute(int,bool remote){assert(remote);}
void cJSON_Delete(int){}
'''
post=r'''
int main(){
 for(mode=0;mode<4;++mode){
  times.clear();conns.clear();init=closed=disc=alarms=cloud=tick=0;
  wifiUp=mode!=3;pppUp=false;status=mode==1?503:200;valid=complete=mode!=2;
  try{network(nullptr);}catch(Done&){}
  printf("case %d time_ms:session",mode);
  for(size_t i=0;i<times.size();i++)printf(" %d:%d",times[i],conns[i]);
  printf(" cloud=%d disconnect=%d closed=%d\n",cloud,disc,closed);
  if(mode==0){
   assert(times==std::vector<int>({0,10000,12000,32000,39000,45000}));
   assert(conns==std::vector<int>({1,1,2,2,3,3}));assert(closed==2);
  }
  if(mode==1)assert(disc==1&&closed==3&&cloud==-1);
  if(mode==2)assert(closed==2&&init==3&&cloud==1);
  if(mode==3)assert(times==std::vector<int>({4000}));
 }
}
'''
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp)/'uplink.cpp';p.write_text(pre+task+post)
 subprocess.run(['c++','-std=c++17',str(p),'-o',tmp+'/uplink'],check=True)
 subprocess.run([tmp+'/uplink'],check=True)
