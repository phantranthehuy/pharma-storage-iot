// Host-only checks of the supervised pulse with synthetic inputs.
#include "../main/core.hpp"
#include <atomic>
#include <cassert>
#include <cstdio>
#define ESP_ERROR_CHECK(x) assert((x)==0)
enum {GPIO_NUM_0,GPIO_NUM_10,GPIO_MODE_INPUT_OUTPUT};
static int64_t us=6500000,expires=0,began=0,ended=0;
static int pin=0,scenario=0;
static bool sensor=true;
struct Guard{Guard(){}};
using esp_timer_handle_t=void(*)(void*);
struct esp_timer_create_args_t{esp_timer_handle_t callback;const char *name;};
static esp_timer_handle_t cb;
static int esp_timer_create(esp_timer_create_args_t *args,esp_timer_handle_t *timer){*timer=args->callback;return 0;}
static int esp_timer_start_once(esp_timer_handle_t timer,int dt){cb=timer;expires=us+dt;return 0;}
static void esp_timer_stop(esp_timer_handle_t){expires=0;}
static int gpio_set_direction(int,int){return 0;}
static int64_t ms(){return us/1000;}
static int64_t esp_timer_get_time(){return us;}
static int gpio_get_level(int g){return g==GPIO_NUM_0?!(scenario==5&&pin):pin;}
static void gpio_set_level(int,int v){if(v&&!pin)began=us;if(!v&&pin)ended=us;pin=v;}
static void delay(int t){us+=t*1000;if(expires&&us>=expires){expires=0;cb(nullptr);}}
static int measure(int k){
 if(k==3)return !pin?(scenario==6?100:0):scenario==1?660:scenario==2?0:scenario==7?-1:480;
 if(k!=2)return 575;
 if(scenario==3||(scenario==4&&pin&&us-began>=80000))return 570;
 return 1780;
}
#include "../monitor/shot.inc"
int main(int argc,char**argv){
 assert(argc==2);scenario=atoi(argv[1]);sensor=scenario!=8;
 singlePulse();assert(!pin);
 const int expected[]={500,0,200,0,80,0,0,0,0};
 assert(ended-began==1000*expected[scenario]);
 assert(bool(began)==(scenario!=3&&scenario!=6&&scenario!=8));
 auto was=began;singlePulse();assert(began==was&&!pin);
 printf("PASS case=%d on_ms=%lld\n",scenario,(long long)(ended-began)/1000);
}
