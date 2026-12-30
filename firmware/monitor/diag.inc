  ESP_ERROR_CHECK(gpio_input_enable(GPIO_NUM_17));
  int high=0;
  for(int k=0;k<100;k++){high+=gpio_get_level(GPIO_NUM_18);delay(10);}
  printf("TEST IDLE tx=%d rx_high=%d samples=100\n",gpio_get_level(GPIO_NUM_17),high);
  bool found=false;
  for(int baud:{115200,9600,57600,38400,19200,230400,115200}){
   uart_set_baudrate(port,baud);
   for(int i=0;i<2&&!found;i++){
    found=at("AT","OK",1150);
    printf("TEST UART %d ok=%d bytes=%u rx=%d\n",baud,found,(unsigned)strlen(reply),gpio_get_level(GPIO_NUM_18));
   }
   if(found)break;
  }
  if(!found){
   gpio_reset_pin(GPIO_NUM_17);gpio_reset_pin(GPIO_NUM_18);gpio_set_level(GPIO_NUM_12,0);
   delay(6000);gpio_set_level(GPIO_NUM_12,1);delay(9000);
   uart_set_pin(port,17,18,UART_PIN_NO_CHANGE,UART_PIN_NO_CHANGE);
  }
