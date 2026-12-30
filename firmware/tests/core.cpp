#include "../main/core.hpp"
#include <cassert>
#include <cstdio>
int main(){
 uint8_t x[]={0xbe,0xef};assert(crc8(x)==0x92);
 int test[]={0,1,-2,2,-2,-2,-2,3};
 for(int mask=0;mask<8;mask++){
  int a[3];for(int j=0;j<3;j++)a[j]=(mask>>j&1)?1810:600;
  assert(test[mask]==levelOf(a));
 }
 for(int f:{-1,0,3050,1100}){int a[]={600,600,f};assert(levelOf(a)==-1);}
 int readings[][3]={{585,558,571},{1781,558,585},{1778,1781,585},{1792,1781,1781}};
 for(int i=0;i<4;i++)assert(levelOf(readings[i])==i);
 for(int i=0;i<3;i++)for(int f:{-1,0,179,180,349,951,1299,2301,2700,2701,3050}){
  int v[]={585,558,571};v[i]=f;assert(levelOf(v)==-1);
 }
 Config c;c.minMA=40;c.maxMA=350;c.runSec=30;
 Pump p;p.extraSec=0;p.enabled=true;p.tick(c,0,2,0,true);assert(!p.duty);
 p.tick(c,500,2,0,true);assert(p.duty==50);
 p.tick(c,700,3,90,true);p.tick(c,1300,3,120,true);assert(p.duty==100);
 p.tick(c,1400,1,200,true);p.tick(c,2100,1,190,true);assert(p.duty==50);
 p.tick(c,2200,0,100,true);assert(!p.duty);
 for(int e=1;e<=5;e++){
  p=Pump{};p.enabled=true;p.tick(c,0,2,0,true);p.tick(c,600,2,0,true);
  p.tick(c,1600,2,0,true);
  p.tick(c,e==3?30600:2300,e==1?-1:2,e==2?351:e==4?0:100,e!=5);
  assert(!p.duty&&p.lock==(e==5?1:e));
 }
 p=Pump{};p.test=50;p.end=10000;p.tick(c,10,-1,0,false);assert(p.duty==50);p.tick(c,10000,-1,90,false);assert(!p.duty&&!p.test);
 Config rc;rc.maxMA=200;rc.runSec=5;
 assert(rc.realTestReady());
 int64_t arm=60000;p=Pump{};
 assert(!p.startTest(rc,100,0,50,arm,true,false));
 assert(!p.startTest(rc,100,40,50,arm,true,true));
 assert(arm==60000&&p.startTest(rc,100,0,50,arm,true,true));
 assert(!arm&&p.end==5100&&p.test==50);
 assert(!p.startTest(rc,101,0,50,arm,true,true));
 p.stop();arm=60000;assert(p.startTest(rc,100,0,50,arm,false,false)&&p.end==10100);
 p.stop();arm=100;assert(!p.startTest(rc,100,0,50,arm,true,true));
 
 p=Pump{};p.test=100;p.end=5000;p.tick(rc,10,-1,180,false,true);assert(p.duty==100);
 p.tick(rc,20,-1,201,false,true);assert(!p.duty&&p.lock==2);
 p=Pump{};p.test=50;p.end=5000;p.tick(rc,10,-1,180,false,true);p.tick(rc,5000,-1,180,false,true);assert(!p.duty&&!p.test);
 rc.maxMA=0;assert(!rc.realTestReady());p=Pump{};p.test=50;p.end=5000;p.tick(rc,10,-1,0,false,true);assert(!p.duty&&p.lock==2);
 Predictor<5> five;
 Predictor<20> twenty;
 Predictor<30> thirty;
 for(int i=0;i<125;i++){
  five.minute(25,60,1,false,true);
  twenty.minute(25,60,1,false,true);
  thirty.minute(25,60,1,false,true);
 }
 assert(five.m.t.n==120 && twenty.m.t.n==105 && thirty.m.t.n==95);
 assert(five.m.t.scored>0 && twenty.m.h.scored>0 && thirty.m.t.scored>0);
 assert(five.m.t.err==0 && twenty.m.h.err==0 && thirty.m.t.err==0);
 Predictor<60> hour;
 for(int i=0;i<90;i++){
  hour.minute(25,60,1,false,true);
  assert(hour.m.t.n==std::max(0,i-59));
 }
 assert(hour.support>=20&&hour.m.t.n==30&&hour.pt==25);
 hour.reset();hour.minute(21,50,0,false,true);assert(!hour.support&&!hour.m.t.n);
 Learner l;
 for(int i=0;i<60000;i++){
  l.minute(25+3*sin(i*.07),65+2*cos(i*.05),(i/100)%4,false,true);
  assert(std::isfinite(l.pt)&&std::isfinite(l.ph));
  if(l.support>=20)assert(l.wet[0]>=l.wet[1]&&l.wet[1]>=l.wet[2]&&l.wet[0]<=1);
 }
 assert(l.m.t.n==59990&&l.m.nLevel>0);
 printf("Core OK. Synthetic MAE %.3f C %.3f %%RH\n",l.m.t.err,l.m.h.err);
}
