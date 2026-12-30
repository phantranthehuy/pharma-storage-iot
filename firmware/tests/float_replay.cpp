#include "../main/core.hpp"
#include <cassert>
#include <iostream>
#include <string>
#include <sstream>
int main(){
 Config cfg;cfg.minMA=40;cfg.maxMA=350;cfg.runSec=120;
 Pump sim;sim.enabled=true;
 std::string line,when,kind;int previous=-1,old=-1,session=0;
 int64_t offset=0,last=0;int count=0;
 while(std::getline(std::cin,line)){
  std::istringstream s(line);s>>when>>kind;
  if(kind=="CONNECT"){session++;offset=last+1;}
  if(kind!="IO"||session>2)continue;
  int64_t time;int v[3];
  if(!(s>>time>>v[0]>>v[1]>>v[2]))continue;
  last=offset+time;int level=levelOf(v);
  assert(level>=0&&level<4);
  assert(level==previous||level==previous+1);
  sim.tick(cfg,last,level,sim.duty?150:0,true);
  if(level!=previous||sim.duty!=old)
    std::cout<<when<<" replay_level="<<level<<" simulated_duty="<<sim.duty<<'\n';
  old=sim.duty;previous=level;++count;
  if(sim.duty==100)break;
 }
 assert(previous==3&&old==100);
 std::cout<<count<<" real ADC rows, synthetic current, no physical pump command\n";
}
