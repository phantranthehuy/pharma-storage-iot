#include "../main/core.hpp"
#include <cassert>
int main(){
 Config c;c.runSec=60;c.minMA=30;c.maxMA=325;
 Pump p;p.extraSec=0;p.policy={60,70,100,2,5,60,63};assert(p.policy.valid());
 p.enabled=true;
 for(int i=0;i<5;i++){
  int levels[]={1,2,3,1,0},expected[]={0,70,100,60,0};
  for(int j=0;j<=500;j+=100)p.tick(c,1000*i+j,levels[i],80,true);
  assert(p.duty==expected[i]);
 }
 p.stop();assert(!p.runManual(5000,70,10));assert(!p.runManual(10000,70,61));assert(p.runManual(10000,45,45));p.tick(c,10010,1,0,true);assert(p.duty==45);p.tick(c,55000,1,50,true);assert(!p.enabled&&!p.duty);
 for(int i=0;i<6;i++){
  p=Pump{};assert(p.runManual(0,70,5));p.tick(c,50,1,0,true);assert(p.duty==70);
  p.tick(c,1000,1,0,true);
  p.tick(c,i==0?5000:1600,i==1?0:i==2?-1:1,i==3?326:i==4?0:60,i!=5);
  assert(!p.enabled&&!p.duty&&!p.manual);
  assert(p.lock==(i<2?0:i==3?2:i==4?4:1));
 }
}
