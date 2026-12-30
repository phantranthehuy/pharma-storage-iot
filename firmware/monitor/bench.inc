static void bench(void*){
 int64_t until=0;
 Config model;model.minMA=1;model.maxMA=300;model.runSec=120;
 Pump sim;sim.enabled=true;
 ESP_ERROR_CHECK(gpio_set_direction(GPIO_NUM_11,GPIO_MODE_INPUT_OUTPUT));
 char seqCmd=0;int64_t arm=0;
 int prev=-10,last=-1,oldB=-1;int64_t next=0;
 while(true){
  int sample[5];for(int i=0;i<5;i++)sample[i]=measure(i);
  int l=levelOf(sample);
  int c=getchar();if(c==EOF)clearerr(stdin);
  int64_t now=ms();
  if(c=='@'){seqCmd=1;arm=now+300;}
  else if(c!=EOF){
   if(c=='P'&&seqCmd&&now<arm&&now>until)unloaded();
   seqCmd=0;
  }
  if(c=='B'&&now>until+1500)until=now+5000;
  if(c=='!')until=0;
  int buzz=now<until;
  gpio_set_level(GPIO_NUM_11,buzz);
  gpio_set_level(GPIO_NUM_15,now%2000<120);
  if(oldB!=buzz)printf("BEEP %lld cmd=%d pin=%d\n",now,buzz,gpio_get_level(GPIO_NUM_11));
  if(l==0&&!sim.duty){sim.lock=0;sim.enabled=true;}
  sim.tick(model,now,l,sim.duty?150:0,true);
  {
   Guard g;
   std::copy_n(sample,5,mv);level=l;ma=mv[3]<0?-1:mv[3]/2;
  }
  if(now>=next||l!=prev||last!=sim.duty||oldB!=buzz){
   printf("IO %lld %d %d %d %d %d %d %d %d %d %d\n",now,sample[0],sample[1],sample[2],sample[3],sample[4],l,buzz,sim.duty,sim.lock,pump.duty);
   prev=l;last=sim.duty;oldB=buzz;next=now+200;
  }
  delay(20);
 }
}
