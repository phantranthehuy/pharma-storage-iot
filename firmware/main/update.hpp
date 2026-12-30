#pragma once
#include "esp_https_ota.h"
#include "esp_ota_ops.h"
#include "esp_app_desc.h"
#include "esp_timer.h"
#include <atomic>
static int firmware(){return atoi(esp_app_get_description()->version);}
static void otaBoot(){
 esp_ota_img_states_t state;
 if(esp_ota_get_state_partition(esp_ota_get_running_partition(),&state)!=ESP_OK||state!=ESP_OTA_IMG_PENDING_VERIFY)return;
 otaStatus=1;
 esp_timer_create_args_t t{};
 t.callback=[](void*){if(otaStatus==1)esp_restart();};
 t.name="ota-check";
 esp_timer_handle_t timer;
 ESP_ERROR_CHECK(esp_timer_create(&t,&timer));
 ESP_ERROR_CHECK(esp_timer_start_once(timer,240000000));
}
static void updateAfterUpload(int version){
 if(otaStatus==1){
  if(esp_ota_mark_app_valid_cancel_rollback()==ESP_OK)otaStatus=0;
  return;
 }
 static int attempts=0;
 static int64_t retryAt=0;
 static int lastOffer=0;
 if(otaStatus==-1&&attempts<3&&esp_timer_get_time()>=retryAt)otaStatus=0;
 if(version<=firmware()||version>999999||otaStatus<0)return;
 {Guard g;
  if(pump.enabled||pump.duty||pump.test||armed>ms())return;
  otaStatus=-1;
 }
 if(lastOffer!=version){attempts=0;lastOffer=version;}
 ++attempts;
 retryAt=esp_timer_get_time()+600000000;
 uint32_t tried=0;
 auto err=nvs_get_u32(kv,"ota_tried",&tried);
 if((err!=ESP_OK&&err!=ESP_ERR_NVS_NOT_FOUND)||tried>=uint32_t(version)){otaStatus=-2;return;}
 char url[192];
 const char* base=CLOUD_URL;const char* end=strstr(base,"/ingest");
 if(!end||end-base>150)return;
 snprintf(url,sizeof url,"%.*s/ota/%d.bin",int(end-base),CLOUD_URL,version);
 esp_http_client_config_t http{};
 http.url=url;http.crt_bundle_attach=esp_crt_bundle_attach;http.disable_auto_redirect=true;http.timeout_ms=25000;
 esp_https_ota_config_t cfg{};
 cfg.http_config=&http;
 cfg.http_client_init_cb=[](esp_http_client_handle_t c){return esp_http_client_set_header(c,"X-Key",DEVICE_KEY);};
 esp_https_ota_handle_t h=nullptr;
 otaStatus=-1;
 if(esp_https_ota_begin(&cfg,&h)!=ESP_OK)return;
 esp_app_desc_t desc{};
 char expected[16];snprintf(expected,sizeof expected,"%d",version);
 if(esp_https_ota_get_img_desc(h,&desc)!=ESP_OK||strncmp(desc.project_name,"r12",sizeof desc.project_name)||strncmp(desc.version,expected,sizeof desc.version)){esp_https_ota_abort(h);return;}
 auto start=esp_timer_get_time();
 do{err=esp_https_ota_perform(h);}while(err==ESP_ERR_HTTPS_OTA_IN_PROGRESS&&esp_timer_get_time()-start<300000000);
 if(err!=ESP_OK||!esp_https_ota_is_complete_data_received(h)||nvs_set_u32(kv,"ota_tried",version)!=ESP_OK||nvs_commit(kv)!=ESP_OK){esp_https_ota_abort(h);return;}
 if(esp_https_ota_finish(h)==ESP_OK)esp_restart();
}
