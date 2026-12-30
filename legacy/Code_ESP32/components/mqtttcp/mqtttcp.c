/* MQTT (over TCP) Example

   This example code is in the Public Domain (or CC0 licensed, at your option.)

   Unless required by applicable law or agreed to in writing, this
   software is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
   CONDITIONS OF ANY KIND, either express or implied.
*/

#include <stdio.h>
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <stdlib.h>

#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/semphr.h"
#include "freertos/queue.h"

#include "lwip/sockets.h"
#include "lwip/dns.h"
#include "lwip/netdb.h"

#include "wificon.h"
#include "mqtttcp.h"
#include "output.h"
#include "cJSON.h"

int value;
bool params;
const char *mqtt_topic;
const  char *mqtt_message;
float mqtt_data;
const char payload[20];
static const char *TAG = "MQTT_EXAMPLE";
static esp_mqtt_client_handle_t client ;
subcribe_callback_t subcribe_callback = NULL;

static bool s_mqtt_connected = false;

static void mqtt_event_handler(void *handler_args, esp_event_base_t base, int32_t event_id, void *event_data)
{
    ESP_LOGD(TAG, "Event dispatched from event loop base=%s, event_id=%d", base, event_id);
    esp_mqtt_event_handle_t event = event_data;
    esp_mqtt_client_handle_t client = event->client;
    int msg_id;
    switch ((esp_mqtt_event_id_t)event_id) {
    case MQTT_EVENT_CONNECTED:
        ESP_LOGI(TAG, "MQTT_EVENT_CONNECTED");
        s_mqtt_connected = true;
        msg_id = esp_mqtt_client_publish(client, "/topic/qos1", "data_3", 0, 1, 0);
        ESP_LOGI(TAG, "sent publish successful, msg_id=%d", msg_id);

        msg_id = esp_mqtt_client_subscribe(client, "v1/devices/me/rpc/request/+", 0);
        ESP_LOGI(TAG, "Subscribed to RPC request topic: v1/devices/me/rpc/request/+, msg_id=%d", msg_id);

        msg_id = esp_mqtt_client_subscribe(client, "v1/devices/me/attributes", 0);
        ESP_LOGI(TAG, "Subscribed to Attributes topic: v1/devices/me/attributes, msg_id=%d", msg_id);

        msg_id = esp_mqtt_client_subscribe(client, "v1/devices/me/pump", 0);
        ESP_LOGI(TAG, "Subscribed to Pump topic: v1/devices/me/pump, msg_id=%d", msg_id);
        break;
    case MQTT_EVENT_DISCONNECTED:
        ESP_LOGI(TAG, "MQTT_EVENT_DISCONNECTED");
        s_mqtt_connected = false;
        break;

    case MQTT_EVENT_SUBSCRIBED:
        ESP_LOGI(TAG, "MQTT_EVENT_SUBSCRIBED, msg_id=%d", event->msg_id);
        break;
    case MQTT_EVENT_UNSUBSCRIBED:
        ESP_LOGI(TAG, "MQTT_EVENT_UNSUBSCRIBED, msg_id=%d", event->msg_id);
        break;
    case MQTT_EVENT_PUBLISHED:
        ESP_LOGI(TAG, "MQTT_EVENT_PUBLISHED, msg_id=%d", event->msg_id);
        break;
    case MQTT_EVENT_DATA:
        ESP_LOGI(TAG, "MQTT_EVENT_DATA received");
        ESP_LOGI(TAG, "TOPIC=%.*s", event->topic_len, event->topic);
        ESP_LOGI(TAG, "DATA=%.*s", event->data_len, event->data);

        char buf[256];
        int len = (event->data_len < (sizeof(buf) - 1)) ? event->data_len : (sizeof(buf) - 1);
        memcpy(buf, event->data, len);
        buf[len] = '\0';

        int target_duty = -1;

        cJSON *json = cJSON_Parse(buf);
        if (json != NULL) {
            // 1. Dạng ThingsBoard RPC: {"method": "setPumpPwm", "params": 150} hoặc {"method": "150", "params": true}
            cJSON *params_item = cJSON_GetObjectItem(json, "params");
            cJSON *method_item = cJSON_GetObjectItem(json, "method");

            if (params_item != NULL) {
                if (cJSON_IsNumber(params_item)) {
                    target_duty = params_item->valueint;
                } else if (cJSON_IsBool(params_item)) {
                    target_duty = cJSON_IsTrue(params_item) ? 255 : 0;
                } else if (cJSON_IsString(params_item) && params_item->valuestring != NULL) {
                    target_duty = atoi(params_item->valuestring);
                }
            }

            if (target_duty < 0 && method_item != NULL) {
                if (cJSON_IsNumber(method_item)) {
                    target_duty = method_item->valueint;
                } else if (cJSON_IsString(method_item) && method_item->valuestring != NULL) {
                    // Nếu method truyền trực tiếp con số dạng chuỗi "150"
                    target_duty = atoi(method_item->valuestring);
                }
            }

            // 2. Dạng Key-Value JSON: {"pump_pwm": 150}, {"pump": 100}, {"pwm": 128}, {"duty": 200}
            if (target_duty < 0) {
                cJSON *pwm_item = cJSON_GetObjectItem(json, "pump_pwm");
                if (!pwm_item) pwm_item = cJSON_GetObjectItem(json, "pwm");
                if (!pwm_item) pwm_item = cJSON_GetObjectItem(json, "pump");
                if (!pwm_item) pwm_item = cJSON_GetObjectItem(json, "duty");

                if (pwm_item != NULL) {
                    if (cJSON_IsNumber(pwm_item)) {
                        target_duty = pwm_item->valueint;
                    } else if (cJSON_IsBool(pwm_item)) {
                        target_duty = cJSON_IsTrue(pwm_item) ? 255 : 0;
                    } else if (cJSON_IsString(pwm_item) && pwm_item->valuestring != NULL) {
                        target_duty = atoi(pwm_item->valuestring);
                    }
                }
            }

            cJSON_Delete(json);
        } else {
            // 3. Chuỗi thuần túy dạng "150" hoặc "0"
            if (len > 0) {
                target_duty = atoi(buf);
            }
        }

        if (target_duty >= 0) {
            ESP_LOGI(TAG, ">>> Controlled Pump PWM via MQTT: %d / 255 <<<", target_duty);
            pump_pwm_set_duty((uint32_t)target_duty);

            // Gửi ngay gói tin phản hồi ACK lên Web để báo đã nhận lệnh và thay đổi thành công
            char ack_payload[256];
            snprintf(ack_payload, sizeof(ack_payload),
                "{\"pump_pwm\": %d, \"cmd_ack\": \"OK\", \"cmd_status\": \"Da nhan lenh tu website\", \"pump_status\": \"Thay doi cong suat bom thanh cong\"}",
                target_duty);
            esp_mqtt_client_publish(client, "v1/devices/me/telemetry", ack_payload, 0, 1, 0);

            if (subcribe_callback != NULL) {
                subcribe_callback(target_duty, target_duty > 0);
            }
        }
        break;
    case MQTT_EVENT_ERROR:
        ESP_LOGI(TAG, "MQTT_EVENT_ERROR");
        s_mqtt_connected = false;
        if (event->error_handle->error_type == MQTT_ERROR_TYPE_TCP_TRANSPORT) {
            ESP_LOGI(TAG, "Last errno string (%s)", strerror(event->error_handle->esp_transport_sock_errno));
        }
        break;
    default:
        ESP_LOGI(TAG, "Other event id:%d", event->event_id);
        break;
    }
}

static void mqtt_app_start(char* mqtt_uri, int mqtt_port, char* mqtt_username)
{
    esp_mqtt_client_config_t mqtt_cfg = { 0 };
    mqtt_cfg.broker.address.uri = mqtt_uri;
    mqtt_cfg.credentials.username = mqtt_username;

    client = esp_mqtt_client_init(&mqtt_cfg);
    if (client != NULL) {
        esp_mqtt_client_register_event(client, ESP_EVENT_ANY_ID, mqtt_event_handler, client);
        esp_mqtt_client_start(client);
        ESP_LOGI(TAG, "ESP MQTT Client Started Successfully!");
    } else {
        ESP_LOGE(TAG, "Failed to initialize ESP MQTT Client!");
    }
}

int mqtt_send_task(char* mqtt_topic, char* mqtt_message) {
    if (client == NULL || !s_mqtt_connected) {
        ESP_LOGW(TAG, "Wi-Fi MQTT Client is NOT CONNECTED. Cannot publish!");
        return -1;
    }
    int msg_id;
    printf("===========1==========\n");
    printf("%s\n", mqtt_topic);
    printf("%s\n", mqtt_message);
    printf("===========1==========\n");
    msg_id = esp_mqtt_client_publish(client, mqtt_topic, mqtt_message, 0, 1, 0);
    ESP_LOGI(TAG, "Sent message with ID: %d", msg_id);
    return msg_id;
}

void connect_mqtt(char* mqtt_uri, int mqtt_port, char* mqtt_username)
{
    mqtt_app_start(mqtt_uri, mqtt_port, mqtt_username);
}

void stop_mqtt(void)
{
    if (client != NULL) {
        esp_mqtt_client_stop(client);
        s_mqtt_connected = false;
        ESP_LOGI(TAG, "Wi-Fi MQTT Client Stopped.");
    }
}
void subcribe_set_callback(void *cb){
    subcribe_callback = cb;
}