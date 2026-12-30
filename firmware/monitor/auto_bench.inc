// Supervised automatic control using the same Pump::tick as the integrated firmware.
static esp_timer_handle_t testExpiry;
static bool ran=false;
static int64_t lastOff=-10000;
static void setTestDuty(int duty) {
 ESP_ERROR_CHECK(ledc_set_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0,duty*1023/100));
 ESP_ERROR_CHECK(ledc_update_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0));
}
static void expiry(void*) {
 Guard guardLock;
 if (pump.enabled) {
  pump.stop(3);
  setTestDuty(0);
  lastOff=ms();
  printf("AUTO_STOP %lld timer\n",lastOff);
 }
}
static void bench(void*) {
 Config testConfig;
 testConfig.minMA=30;
 testConfig.maxMA=325;
 testConfig.runSec=30;
 esp_timer_create_args_t args{};
 args.callback=expiry;
 args.name="autoExpiry";
 ESP_ERROR_CHECK(esp_timer_create(&args,&testExpiry));
 bool armPrefix=false;
 int64_t prefixExpiry=0;
 int prevLevel=-9,prevDuty=-1;
 int64_t next=0;
 while(true) {
  int sample[5];
  for(int i=0;i<5;i++)sample[i]=measure(i);
  int l=levelOf(sample);
  int current=sample[3]<0?-1:sample[3]/2;
  int c=getchar();
  if(c==EOF)clearerr(stdin);
  int64_t now=ms();
  {
   Guard lock;
   std::copy_n(sample,5,mv);
   level=l;
   ma=current;
   if(c=='@'){armPrefix=true;prefixExpiry=now+300;}
   else if(c!=EOF){
    if(c=='A'&&armPrefix&&now<prefixExpiry&&!pump.enabled&&!pump.duty&&
       l>=0&&current>=0&&current<20&&sensor&&now-lastOff>=2000&&gpio_get_level(GPIO_NUM_0)){
     pump=Pump{};
     pump.enabled=true;
     ran=false;
     testConfig.runSec=12;
     esp_timer_stop(testExpiry);
     ESP_ERROR_CHECK(esp_timer_start_once(testExpiry,90000000));
     printf("AUTO_ARM %lld level=%d run_s=%d\n",now,l,testConfig.runSec);
    }
    if((c=='H'||c=='L')&&armPrefix&&now<prefixExpiry&&!pump.enabled&&!pump.duty&&
       l>=0&&current>=0&&current<20&&sensor&&now-lastOff>=2000&&gpio_get_level(GPIO_NUM_0)){
     pump=Pump{};
     pump.enabled=true;
     ran=false;
     testConfig.runSec=c=='L'?60:30;
     esp_timer_stop(testExpiry);
     ESP_ERROR_CHECK(esp_timer_start_once(testExpiry,90000000));
     printf("AUTO_ARM %lld level=%d run_s=%d\n",now,l,testConfig.runSec);
    }
    armPrefix=false;
   }
   int old=pump.duty;
   bool wasEnabled=pump.enabled;
   if(pump.enabled) {
    if(c=='!'||!gpio_get_level(GPIO_NUM_0))pump.stop(5);
    else pump.tick(testConfig,now,l,current,sensor);
    if(!old&&pump.duty) {
     ran=true;
     esp_timer_stop(testExpiry);
     ESP_ERROR_CHECK(esp_timer_start_once(testExpiry,testConfig.runSec*1000000LL));
    }
    // Finish the supervised trial at the first dry LOW after an actual run.
    if(ran&&l==0&&!pump.duty&&pump.enabled)pump.stop();
   }
   if(old!=pump.duty)setTestDuty(pump.duty);
   if(wasEnabled&&!pump.enabled) {
    setTestDuty(0);
    esp_timer_stop(testExpiry);
    lastOff=now;
    printf("AUTO_STOP %lld lock=%d level=%d\n",now,pump.lock,l);
   }
   if(now>=next||l!=prevLevel||pump.duty!=prevDuty) {
    printf("AUTO %lld %d %d %d %d %d %d %d %d\n",now,sample[0],sample[1],sample[2],sample[3],l,pump.duty,pump.enabled,pump.lock);
    printf("IO %lld %d %d %d %d %d %d 0 0 0 %d\n",now,sample[0],sample[1],sample[2],sample[3],sample[4],l,pump.duty);
    next=now+100;
    prevLevel=l;prevDuty=pump.duty;
   }
  }
  delay(20);
 }
}
