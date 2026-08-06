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
/*
 * @brief Event handler registered to receive MQTT events
 *
 *  This function is called by the MQTT client event loop.
 *
 * @param handler_args user data registered to the event.
 * @param base Event base for the handler(always MQTT Base in this example).
 * @param event_id The id for the received event.
 * @param event_data The data for the event, esp_mqtt_event_handle_t.
 */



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
        ESP_LOGI(TAG, "sent subscribe successful, msg_id=%d", msg_id);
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
        ESP_LOGI(TAG, "MQTT_EVENT_DATA");
        printf("TOPIC=%.*s\r\n", event->topic_len, event->topic);
        char abc[40];
        snprintf(abc, sizeof(abc), "%.*s\r\n", event->data_len, event->data);
        printf("%s\n", abc);
        cJSON *json = cJSON_Parse(abc);
        if (json != NULL) {
            cJSON *method_item = cJSON_GetObjectItem(json, "method");
            if (method_item != NULL && cJSON_IsString(method_item)) {
                const char *method = method_item->valuestring;
                value = atoi(method); 
                ESP_LOGI("JSON", "Method: %d", value);
            }
            cJSON *params_item = cJSON_GetObjectItem(json, "params");
            if (params_item != NULL && cJSON_IsBool(params_item)) {
                params = cJSON_IsTrue(params_item);
                ESP_LOGI("JSON", "Params: %d", params);
            }
            cJSON_Delete(json);
            subcribe_callback(value,params);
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