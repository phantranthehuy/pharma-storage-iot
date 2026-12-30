#ifndef WIFICON_H
#define WIFICON_H

#pragma once

#include "esp_err.h"
#include "esp_log.h"
#include "nvs_flash.h"
#include "esp_event.h"
#include "esp_wifi.h"
#include "freertos/FreeRTOS.h"

// Tên Bluetooth BLE phát cho điện thoại dò tìm
#define PROV_BLE_DEV_NAME   "PROV_PHARMA_ESP32"

// Các hàm làm việc với NVS & BLE Provisioning
esp_err_t tutorial_init(void);
esp_err_t tutorial_connect(const char* wifi_ssid, const char* wifi_password);
esp_err_t load_wifi_credentials(char *priv_ssid, size_t priv_ssid_len, char *priv_pass, size_t priv_pass_len,
                                char *pub_ssid, size_t pub_ssid_len, char *pub_pass, size_t pub_pass_len);
esp_err_t save_wifi_credentials(const char *priv_ssid, const char *priv_pass,
                                const char *pub_ssid, const char *pub_pass);

esp_err_t start_ble_provisioning(void);
void run_startup_ble_window(int initial_seconds);
esp_err_t connect_wifi_smart(bool *is_wifi_online);
esp_err_t try_reconnect_wifi(void);
bool is_wifi_connected_status(void);

#endif