// Synthetic time and current. No physical pins.
#include "../main/core.hpp"
#include <cassert>
#include <cstdio>
int main(){
 Config c;c.minMA=30;c.maxMA=325;c.runSec=60;
 Pump p;p.extraSec=0;p.enabled=true;
 int64_t now=100;
 for(int round=1;round<=3;++round){
  const int expected[]={0,0,50,100,50,50,0};
  now+=p.policy.rest*1000;
  int step=0;
  for(auto l:{0,1,2,3,2,1,0}){
   p.tick(c,now,l,p.duty?100:0,true);
   p.tick(c,now+500,l,p.duty?100:0,true);
   int want=expected[step++];
   assert(!p.lock&&p.enabled&&p.duty==want);
   printf("cycle=%d ms=%lld level=%d pwm=%d\n",round,(long long)now+500,l,p.duty);
   now+=1000;
  }
 }
}
