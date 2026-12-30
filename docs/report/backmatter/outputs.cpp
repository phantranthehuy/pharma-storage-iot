static void outputs(){
 ledc_set_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0,pump.duty*1023/100);
 ledc_update_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0);
 gpio_set_level(GPIO_NUM_11,ms()<beep||(alarms&&cfg.buzzer&&ms()>=silent&&ms()%3000<400));
 gpio_set_level(GPIO_NUM_15,ms()%(alarms?400:2000)<150);
}
