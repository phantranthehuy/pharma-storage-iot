// Single supervised DC pulse, one use per boot. A separate timer drives the pin low.
static std::atomic<bool> timedOut{false};
static void cut(void*){
 gpio_set_level(GPIO_NUM_10,0);
 timedOut=true;
}
static void singlePulse(){
 static bool used=false;
 if(used||ms()<5000){printf("SHOT refused boot\n");return;}
 used=true;
 for(int i=0;i<25;i++){
  int a[]={measure(0),measure(1),measure(2)};
  int v=measure(3);
  if(levelOf(a)<1||v<0||v>40||!gpio_get_level(GPIO_NUM_0)){
   printf("SHOT refused precheck %d %d\n",levelOf(a),v);return;
  }
  delay(10);
 }
 {Guard lock;if(!sensor){printf("SHOT refused sensor\n");return;}}
 esp_timer_handle_t timer;esp_timer_create_args_t args{};args.callback=cut;args.name="stopPump";
 ESP_ERROR_CHECK(esp_timer_create(&args,&timer));
 ESP_ERROR_CHECK(gpio_set_direction(GPIO_NUM_10,GPIO_MODE_INPUT_OUTPUT));
 struct Read{int t,v,l,pin;};Read log[60]{};int n=0;
 auto start=esp_timer_get_time();
 const char* reason="time";
 ESP_ERROR_CHECK(esp_timer_start_once(timer,500000));
 if(esp_timer_get_time()-start<2000&&!timedOut)gpio_set_level(GPIO_NUM_10,1);
 while(!timedOut&&n<60&&esp_timer_get_time()-start<500000){
  int v=measure(3),a[]={measure(0),measure(1),measure(2)},l=levelOf(a);
  int t=int((esp_timer_get_time()-start)/1000);
  log[n++]={t,v,l,gpio_get_level(GPIO_NUM_10)};
  if(v<0||v>=650){reason="current";break;}
  if(t>=200&&v<60){reason="low_current";break;}
  if(l<1){reason="level";break;}
  if(!gpio_get_level(GPIO_NUM_0)){reason="button";break;}
  delay(10);
 }
 gpio_set_level(GPIO_NUM_10,0);
 auto end=esp_timer_get_time();
 esp_timer_stop(timer);
 printf("SHOT end t0_us=%lld elapsed_us=%lld reason=%s pin=%d count=%d\n",start,end-start,reason,gpio_get_level(GPIO_NUM_10),n);
 for(int i=0;i<n;i++)printf("LOAD %d %d %d %d\n",log[i].t,log[i].v,log[i].l,log[i].pin);
}
