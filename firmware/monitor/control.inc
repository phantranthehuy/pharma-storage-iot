 if(xTaskCreate(modemTask,"lte",8192,nullptr,5,nullptr)!=pdPASS)abort();
 xTaskCreate([](void*){
  int64_t next=60000;
  int64_t hot=0,humid=0;
  TickType_t tick=xTaskGetTickCount();
  while(true){
   float t=0,h=0;bool ok=sht(t,h);
   {Guard g;sensor=ok;if(ok){temp=t;rh=h;}else ++errors;
    ++seq;
    if(!ok|| (t>=cfg.low&&t<=cfg.high))hot=0;else if(!hot)hot=ms();
    if(!ok|| (h>=cfg.rhLow&&h<=cfg.rhHigh))humid=0;else if(!humid)humid=ms();
    alarms=(!ok?1:0)|(hot&&ms()-hot>=60000?16:0)|(humid&&ms()-humid>=60000?32:0);
    if(ms()>=next){next+=60000;
     auto learn=[&](auto &p){p.minute(temp,rh,-1,false,ok);};
     learn(five);learn(ml);learn(twenty);learn(thirty);learn(hour);learnedAt=ms();validPrediction=ok;
    }}
   printf("SAMPLE %lld %u %d %d %.3f %.3f %u %d %d %d %d %d %d\n",ms(),seq,ok,addr,t,h,errors,int(wifiUp.load()),int(pppUp.load()),radioState.load(),signalRSSI.load(),sendState.load(),five.m.t.n);
   vTaskDelayUntil(&tick,pdMS_TO_TICKS(2000));
  }
 },"sensor",6144,nullptr,6,nullptr);
 wifi_config_t sta{};strlcpy((char*)sta.sta.ssid,WIFI1,sizeof sta.sta.ssid);
 strlcpy((char*)sta.sta.password,PASS1,sizeof sta.sta.password);
 sta.sta.threshold.authmode=WIFI_AUTH_WPA2_PSK;
 ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA,&sta));
 int64_t resume=0,retry=0;bool shown=false;
 while(true){
  int c=getchar();if(c==EOF)clearerr(stdin);
  if(c=='X')modemOn=false;
  if(c=='D'&&wifiUp){resume=ms()+90000;esp_wifi_disconnect();printf("TEST disconnect\n");}
  if(c=='W'){resume=retry=0;}
  if(c=='S'&&wifiUp&&radioState==3&&!sendState)alertPending=16;
  if(c=='I'){char* d=snapshot();printf("STATE %s\n",d);free(d);}
  if(c=='P'&&(wifiUp||pppUp)){
   esp_http_client_config_t o{};o.url="https://connectivitycheck.gstatic.com/generate_204";o.timeout_ms=10000;o.crt_bundle_attach=esp_crt_bundle_attach;o.disable_auto_redirect=true;
   auto h=esp_http_client_init(&o);
   if(h){auto e=esp_http_client_perform(h);printf("TEST HTTPS %lld wifi=%d ppp=%d status=%d rc=%s\n",ms(),int(wifiUp.load()),int(pppUp.load()),esp_http_client_get_status_code(h),esp_err_to_name(e));esp_http_client_cleanup(h);}
  }
  if(!wifiUp){shown=false;if(ms()>=resume&&ms()>=retry){esp_wifi_connect();retry=ms()+12000;}}
  if(wifiUp&&!shown){esp_netif_ip_info_t ip{};esp_netif_get_ip_info(esp_netif_get_handle_from_ifkey("WIFI_STA_DEF"),&ip);printf("TEST STA " IPSTR "\n",IP2STR(&ip.ip));shown=true;}
  delay(100);
 }
}
