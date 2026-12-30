#include "../main/core.hpp"
#include <cassert>
int main(){
 Config c;c.minMA=30;c.maxMA=325;c.runSec=90;
 Pump p;p.policy.limit=91;assert(!p.policy.valid());p.policy.limit=90;
 assert(p.policy.valid()&&p.extraSec==3);p.enabled=true;
 p.tick(c,0,2,0,true);p.tick(c,500,2,0,true);assert(p.duty==50);
 for(int t=0;t<=3;t++){
  auto q=p;q.extraSec=t;q.tick(c,62000,0,60,true);
  if(t){q.tick(c,62000+t*1000-1,0,60,true);assert(q.duty==50);}
  q.tick(c,62000+t*1000,0,60,true);assert(!q.duty&&!q.lock);
 }
 auto q=p;q.tick(c,90000,0,60,true);q.tick(c,90500,0,60,true);assert(!q.duty&&q.lock==3);
 q=p;q.tick(c,62000,0,326,true);assert(q.lock==2&&!q.duty);
 q=p;q.tick(c,62000,0,0,true);q.tick(c,62500,0,0,true);assert(q.lock==4&&!q.duty);
 q=p;q.tick(c,62000,-1,60,true);assert(q.lock==1&&!q.duty);
 q=p;q.tick(c,62000,0,60,true);q.stop();q.tick(c,62010,0,60,true);assert(!q.duty);
 c.runSec=120;q=p;q.tick(c,90499,1,60,true);assert(!q.runningLong(90499,1));
 q.tick(c,90500,1,60,true);assert(q.runningLong(90500,1)&&q.duty&&!q.lock);
 q.tick(c,119999,1,60,true);assert(q.duty&&!q.lock);
 q.tick(c,120500,1,60,true);assert(!q.duty&&q.lock==3);
 q=p;q.tick(c,95000,0,60,true);q.tick(c,98000,0,60,true);assert(!q.duty&&!q.lock);
 q=p;q.tick(c,95000,1,326,true);assert(q.lock==2&&!q.duty);
}
