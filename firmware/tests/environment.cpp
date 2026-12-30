#include "../main/core.hpp"
#include <cstdio>
#include <cassert>
template<int H> void trial(int scenario){
 Predictor<H> p;
 for(int k=0;k<1440;k++){
  double x=6.28318530718*k/360;
  float t=25+2*sin(x)+.08*sin(19*x),h=60-6*sin(x)+.24*cos(9*x);
  if(scenario==1){t=25;h=60;}
  if(scenario==2&&k>=600&&k<900){t+=4;h-=12;}
  bool valid=scenario!=3||k%17!=0;
  p.minute(t,h,-1,false,valid);
  assert(std::isfinite(p.pt)&&p.ph>=0&&p.ph<=100);
  if(k<H)assert(p.m.t.n==0);
  if(k==H+29&&scenario!=3)assert(p.m.t.n==30);
 }
 assert(p.m.t.scored>1100);
 if(scenario==1)assert(p.m.t.err==0&&p.m.h.err==0);
 printf("%d,%d,%d,%.5f,%.5f,%.5f,%.5f\n",scenario,H,p.m.t.scored,p.m.t.err,p.m.t.base,p.m.h.err,p.m.h.base);
}
int main(){
 uint8_t d[]={0xbe,0xef};assert(crc8(d)==0x92);
 for(int i=0;i<16;i++){d[i/8]^=1<<(i%8);assert(crc8(d)!=0x92);d[i/8]^=1<<(i%8);}
 puts("scenario,horizon,n,T_MAE,T_hold,RH_MAE,RH_hold");
 for(int i=0;i<4;i++){trial<5>(i);trial<10>(i);trial<20>(i);trial<30>(i);trial<60>(i);}
}
