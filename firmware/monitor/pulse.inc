// Only for the unloaded J601 connector. Test must be explicitly requested via USB.
static void pwmOff(void*){
 ledc_set_duty_and_update(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0,0,0);
}
static void readPin(int duty){
 int count=0,n=0,high=0,old=gpio_get_level(GPIO_NUM_10);
 auto start=esp_timer_get_time();
 while(esp_timer_get_time()-start<25000){
  int v=gpio_get_level(GPIO_NUM_10);n++;high+=v;count+=v&&!old;old=v;
 }
 printf("PIN %lld duty=%d reg=%u window_us=%lld rises=%d high=%d n=%d\n",ms(),duty,
   (unsigned)ledc_get_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0),esp_timer_get_time()-start,count,high,n);
}
static void unloaded(){
 static esp_timer_handle_t expiry;
 if(!expiry){
  esp_timer_create_args_t args{};args.callback=pwmOff;args.name="off";
  ESP_ERROR_CHECK(esp_timer_create(&args,&expiry));
 }
 ESP_ERROR_CHECK(gpio_input_enable(GPIO_NUM_10));
 readPin(0);
 for(int duty:{50,100}){
  if(int v=measure(3);v<0||v>=60)break;
  ESP_ERROR_CHECK(esp_timer_start_once(expiry,250000));
  ESP_ERROR_CHECK(ledc_set_duty_and_update(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0,duty*1023/100,0));
  delay(10);
  readPin(duty);
  pwmOff(nullptr);esp_timer_stop(expiry);
  delay(150);readPin(0);
 }
}
