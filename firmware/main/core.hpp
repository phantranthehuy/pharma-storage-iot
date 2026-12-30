#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
using std::clamp;
struct Config{
 float low=15, high=30, rhLow=30,rhHigh=70, offsetT=0,offsetH=0;
 int delaySec=60,minMA=0,maxMA=0,runSec=0,zeroMV=0;
 bool buzzer=false;
 bool tuned()const{return minMA>0&&maxMA>minMA&&maxMA<=450&&runSec>0&&runSec<=120;}
 bool realTestReady()const{return maxMA>0&&maxMA<=450&&runSec>0&&runSec<=120&&minMA>=0&&minMA<maxMA;}
};
inline uint8_t crc8(const uint8_t* x){
 uint8_t v=255;
 for(int i=0;i<2;i++){v^=x[i];for(int j=0;j<8;j++)v=(v&128)?(v<<1)^0x31:v<<1;}
 return v;
}
// R12 bottle harness, 2026-12-18. mv[] stays in PCB order GPIO5,6,7.
// J502=physical LOW, J503=MID, J504=HIGH. Contacts open on rising water.
inline constexpr int floatInput[]={0,1,2};
inline int contact(int v){
 if(v<0)return -4;
 if(v<180)return -1;
 if(v>=350&&v<=950)return 0;
 if(v>=1300&&v<=2300)return 1;
 return v>2700?-2:-3;
}
inline int levelOf(const int *mv){
 int mask=0;
 for(int i=0;i<3;i++){int a=contact(mv[floatInput[i]]);if(a<0)return -1;mask|=a<<i;}
 return mask==0?0:mask==1?1:mask==3?2:mask==7?3:-2;
}
struct Policy{
 int low=50,mid=50,high=100,start=2,rest=5,limit=60,mask=63;
 bool valid()const{return low>=50&&low<=mid&&mid<=high&&high<=100&&start>=2&&start<=3&&rest>=2&&rest<=300&&limit>=5&&limit<=90&&mask>=0&&mask<=63;}
};
struct Pump{
 Policy policy;
 bool returnAuto=false;
 int manual=0;
 int64_t nextStart=0;
 bool runManual(int64_t now,int pwm,int sec){
  if(manual||lock||test||duty||now<nextStart||pwm<1||pwm>100||sec<1||sec>60||sec>policy.limit)return false;
  returnAuto=enabled;manual=pwm;enabled=true;started=now;end=now+sec*1000;return true;
 }
 int duty=0,lock=0,test=0;
 bool enabled=false;
 int64_t started=0,end=0,stable=0,bad=0,lowSince=0;
 int extraSec=3;
 int prev=-9;
 void stop(int why=0){returnAuto=false;manual=duty=test=0;enabled=false;if(why)lock=why;bad=0;}
 bool startTest(const Config& c,int64_t now,int ma,double requested,int64_t& armed,bool realTest,bool configured){
  if(now>=armed||lock||duty||test||enabled||ma<0||ma>=40||!(requested>=1&&requested<=100))return false;
  if(realTest&&(!configured||!c.realTestReady()))return false;
  test=(int)requested;end=now+(realTest?std::min(c.runSec,10)*1000:10000);armed=0;return true;
 }
 bool runningLong(int64_t now,int level)const{return enabled&&!manual&&!test&&duty&&level>0&&now-started>=policy.limit*1000;}
 void tick(const Config& c,int64_t now,int level,int ma,bool sensor,bool realTest=false){
  if(level!=prev){prev=level;stable=now;}
  if(level!=0||!duty||manual)lowSince=0;
  else if(!lowSince)lowSince=now;
  if(lock){stop();return;}
  if(test){
   if(now>=end){stop();return;}
   if(ma<0||ma>(realTest?c.maxMA:300)||(realTest&&!c.realTestReady())){stop(2);return;}
   duty=test;return;
  }
  if(!enabled){duty=0;return;}
  if(!sensor||level<0||ma<0||!c.tuned()){stop(1);return;}
  if(ma>c.maxMA){stop(2);return;}
  if(!policy.valid()){stop(1);return;}
  if((!level&&(manual||!duty||now-lowSince>=extraSec*1000))||(manual&&now>=end)){
   if(duty||manual)nextStart=now+policy.rest*1000;
   if(manual){bool resume=returnAuto;stop();enabled=resume;}
   duty=0;bad=0;return;
  }
  if(duty){
   if(now-started>=c.runSec*1000){stop(3);return;}
   if(now-started>800&&ma<c.minMA){
    if(!bad)bad=now;
    if(now-bad>=500){stop(4);return;}
   }else bad=0;
  }
  if(manual){duty=manual;return;}
  if(!level){duty=policy.low;return;}
  if(now>=nextStart&&now-stable>=500&&(level>=policy.start||duty)){
   if(!duty)started=now;
   duty=level==3?policy.high:level==2?policy.mid:policy.low;
  }
 }
};
// Predict the change over ten minutes with recursive least squares.
struct Regression{
 float w[4]{}, P[4][4]{},err=0,base=0;
 int n=0,scored=0;
 Regression(){for(int i=0;i<4;i++)P[i][i]=4;}
 float predict(const float *x)const{
  float v=0;for(int i=0;i<4;i++)v+=x[i]*w[i];return v;
 }
 void learn(const float*x,float y,float previous,bool scoredForecast){
  if(scoredForecast){scored++;err+=(fabsf(previous-y)-err)/scored;base+=(fabsf(y)-base)/scored;}
  float u[4]{},den=.995f;
  for(int i=0;i<4;i++){for(int j=0;j<4;j++)u[i]+=P[i][j]*x[j];den+=x[i]*u[i];}
  float e=y-predict(x);
  for(int i=0;i<4;i++){
   w[i]+=u[i]*e/den;
   for(int j=0;j<4;j++)P[i][j]=(P[i][j]-u[i]*u[j]/den)/.995f;
  }
  float peak=0;for(int i=0;i<4;i++)peak=std::max(peak,P[i][i]);
  if(peak>1000)for(auto &row:P)for(float &v:row)v*=1000/peak;
  n++;
 }
};
struct Model{
 Regression t,h;
 float counts[8][4]{};
 int nLevel=0,correct=0;
};
struct Sample{float t,h,x[4],dt,dh;int state,guess;bool valid,scoredForecast;};
template<int Horizon> struct Predictor{
 Model m;
 Sample ring[Horizon]{};
 int pos=0,support=0;float pt=0,ph=0,wet[3]{};
 void reset(){
  m=Model{};pos=support=0;pt=ph=0;
  std::fill_n(ring,Horizon,Sample{});
  std::fill_n(wet,3,0.f);
 }
 void minute(float t,float h,int level,bool running,bool valid){
  auto &old=ring[pos];auto last=ring[(pos+Horizon-1)%Horizon];
  if(valid&&old.valid){
   m.t.learn(old.x,t-old.t,old.dt,old.scoredForecast);m.h.learn(old.x,h-old.h,old.dh,old.scoredForecast);
  }
  if(level>=0&&old.state>0){
   auto &row=m.counts[old.state-1];
   if(old.guess>=0){m.nLevel++;m.correct+=old.guess==level;}
   for(auto &a:row)a*=.998f;
   row[level]++;
  }
  old={t,h,{1,(t-25)/10,(h-60)/30,last.valid?clamp(t-last.t,-3.f,3.f):0},0,0,level<0?0:1+level+4*running,-1,valid,m.t.n>=30};
  old.dt=clamp(m.t.predict(old.x),-10.f,10.f);old.dh=clamp(m.h.predict(old.x),-30.f,30.f);
  pt=t+old.dt;ph=clamp(h+old.dh,0.f,100.f);old.dh=ph-h;
  support=0;
  if(old.state){
   auto &row=m.counts[old.state-1];float total=0;
   for(float v:row)total+=v;
   support=int(total+.5f);
   if(support>=20)old.guess=std::max_element(row,row+4)-row;
   for(int k=0;k<3;k++){wet[k]=0;for(int j=k+1;j<4;j++)wet[k]+=(row[j]+1)/(total+4);}
  }
  pos=(pos+1)%Horizon;
 }
};
using Learner=Predictor<10>;
