#include "../main/core.hpp"
#include <cassert>
#include <cstdio>
int main(){
 Config c;c.minMA=30;c.maxMA=325;c.runSec=60;
 puts("gpio,connector,channel,mV,contact,level,alarm_mask_float_pump,duty_before,duty_fault,lock,restored_duty");
 for(int bit=0;bit<3;++bit){
  int idx=floatInput[bit];
  for(int fault:{3050,2701,2700,0,-1}){
   int v[]={1781,1778,585};
   Pump p;p.enabled=true;
   p.tick(c,100,levelOf(v),0,true);p.tick(c,600,levelOf(v),0,true);
   int before=p.duty;assert(before==50);
   int old=v[idx];v[idx]=fault;int l=levelOf(v);
   p.tick(c,620,l,64,true);
   int flags=(l<0?2:0)|(p.lock?8:0);
   int duty=p.duty;assert(l==-1&&flags==10&&!duty&&!p.enabled&&p.lock==1);
   v[idx]=old;p.tick(c,670,levelOf(v),0,true);p.tick(c,1300,levelOf(v),0,true);
   assert(!p.enabled&&!p.duty&&p.lock==1);
   assert(contact(fault)==(fault>2700?-2:fault==2700?-3:fault<0?-4:-1));
   printf("%d,J%d,%s,%d,%d,%d,%d,%d,%d,%d,%d\n",idx+5,502+idx,bit==0?"LOW":bit==1?"MID":"HIGH",fault,contact(fault),l,flags,before,duty,p.lock,p.duty);
  }
 }
}
