/*
 * i2c_simple_main.c - Ứng dụng ESP32 đọc cảm biến và gửi MQTT/Email cảnh báo
 */

 #include <stdio.h>
 #include <stdint.h>
 #include <stddef.h>
 #include <string.h>
 #include <stdbool.h>
 
 #include "freertos/FreeRTOS.h"
 #include "freertos/task.h"
 #include "freertos/queue.h"
 #include "esp_log.h"
 
 #include "esp_http_client.h"
 #include "esp_timer.h"
 
 #include "i2c.h"
 #include "wificon.h"
 #include "mqtttcp.h"
 #include "output.h"
 #include "uart.h"
 #include "input.h"
 #include "smtp_client.h"
 #define WIFI_SSID_1        "THIEN NHAN"
#define WIFI_PASS_1        "0989004497"

#define WIFI_SSID_2        "Giangnam Coffee VN"
#define WIFI_PASS_2        ""  // Wifi công cộng (Open Network)

// CẤU HÌNH MQTT CHO WEBSITE (AWS CLOUD VPS)
#define SERVER_IP        "13.237.117.137"
#define URI              "mqtt://13.237.117.137:1883"
#define PORT             1883
#define USERNAME         "ESP32_DEVICE_01" // Tên thiết bị sẽ hiển thị trên Web
#define TOPIC            "v1/devices/me/telemetry"

// Email Configuration
#define SENDER_EMAIL     "phantranthehuy@gmail.com"
#define SENDER_PASSWORD  "bhwrzfnifhcoylng"
#define RECIPIENT_EMAIL  "phantranthehuy@gmail.com" // Gửi cho chính mình hoặc đổi người khác

#define NUM_PHONE        "+84359563407"
#define EN               GPIO_NUM_2  // Đèn LED tích hợp trên mạch ESP32 (IO2)

 #define TEMP_THRESHOLD   30.0f
 #define HUM_THRESHOLD    70.0f
 #define WATER_THRESHOLD  1
 
 // Địa chỉ API Node.js Local
 #define WEB_SERVER_URL   "http://13.237.117.137:3000/api/sensor-data"
 
 static const char *TAG = "esp32";
 extern const uint8_t cacert_pem_start[] asm("_binary_cacert_pem_start");
 extern const uint8_t cacert_pem_end[]   asm("_binary_cacert_pem_end");
 
 static float t2, h2;
 static bool is_wifi_connected = false;
 static bool temp_alert_sent  = false;
 static bool hum_alert_sent   = false;
 static bool water_alert_sent = false;
 
 char cmd[100];
 QueueHandle_t emailQueue;
 
 typedef struct {
     char subject[64];
     char message[256];
 } email_alert_t;
 
 //--------------------------------------------------------------------------------
 // Hàm gửi email
 //--------------------------------------------------------------------------------
 void send_alert_email(const char* subject, const char* message) {
     smtp_client_config_t smtp_cfg = {
        .server          = "smtp.gmail.com",
        .port            = 465,
        .username        = SENDER_EMAIL,
        .password        = SENDER_PASSWORD,
        .use_ssl         = true,
        .skip_cert_verify= true
    };
    if (smtp_client_init(&smtp_cfg) != ESP_OK) {
        ESP_LOGE(TAG, "Failed to initialize SMTP client");
        return;
    }

    smtp_email_t email = {
        .from      = SENDER_EMAIL,
        .from_name = "ESP32 Alert System",
        .to        = RECIPIENT_EMAIL,
        .subject   = subject,
        .message   = message
     };
 
     if (smtp_client_send_email(&email) == ESP_OK) {
         ESP_LOGI(TAG, "Email sent successfully");
     } else {
         ESP_LOGE(TAG, "Failed to send email");
     }
     smtp_client_deinit();
 }
 
 //--------------------------------------------------------------------------------
 // Task để xử lý gửi email từ queue
 //--------------------------------------------------------------------------------
 void email_task(void *arg) {
     email_alert_t alert;
     while (1) {
         if (xQueueReceive(emailQueue, &alert, portMAX_DELAY) == pdPASS) {
             send_alert_email(alert.subject, alert.message);
         }
     }
 }
 
 //--------------------------------------------------------------------------------
 // Kết nối Wi‑Fi
 //--------------------------------------------------------------------------------
 static void connect_wifi(void) {
    connect_wifi_smart(&is_wifi_connected);
}
 
#include <inttypes.h>

static void print_system_health(void) {
    wifi_ap_record_t ap_info;
    if (esp_wifi_sta_get_ap_info(&ap_info) == ESP_OK) {
        ESP_LOGI(TAG, "[SYSTEM HEALTH] Wi-Fi SSID: %s, RSSI: %d dBm | Free RAM Heap: %" PRIu32 " bytes",
                 ap_info.ssid, ap_info.rssi, esp_get_free_heap_size());
    } else {
        ESP_LOGW(TAG, "[SYSTEM HEALTH] Wi-Fi Disconnected | Free RAM Heap: %" PRIu32 " bytes",
                 esp_get_free_heap_size());
    }
}

//--------------------------------------------------------------------------------
// Hàm POST telemetry lên WebAPI mỗi khi được gọi
//--------------------------------------------------------------------------------
static esp_err_t http_post_telemetry(float temperature, float humidity, int water_level) {
    char post_data[160];
    int len = snprintf(post_data, sizeof(post_data),
    "{\"tem\": %.2f, \"hum\": %.2f, \"water\": %d, \"pump_pwm\": %" PRIu32 "}",
    temperature, humidity, water_level, pump_pwm_get_duty());

    esp_http_client_config_t config = {
        .url            = WEB_SERVER_URL,
        .method         = HTTP_METHOD_POST,
        .transport_type = HTTP_TRANSPORT_OVER_TCP,
        .timeout_ms     = 15000
    };

    esp_http_client_handle_t client = esp_http_client_init(&config);
    if (!client) {
        ESP_LOGE(TAG, "Failed to init HTTP client");
        return ESP_FAIL;
    }

    esp_http_client_set_header(client, "Content-Type", "application/json");
    esp_http_client_set_post_field(client, post_data, len);

    esp_err_t err = esp_http_client_perform(client);
    if (err == ESP_OK) {
        int status = esp_http_client_get_status_code(client);
        ESP_LOGI(TAG, "HTTP POST status = %d", status);
    } else {
        ESP_LOGE(TAG, "HTTP POST failed: %s", esp_err_to_name(err));
    }

    esp_http_client_cleanup(client);
    return err;
}
 
 //--------------------------------------------------------------------------------
 // Task gửi MQTT lên Server VPS (Tự động dùng Wi-Fi hoặc 4G SIM Fallback)
 //--------------------------------------------------------------------------------
 void send_mqtt(void *arg) {
     int temp_alert_counter = 0;
     int hum_alert_counter  = 0;
     int http_counter       = 0;
 
     while (1) {
         // Chẩn đoán sức khỏe hệ thống (RSSI Wi-Fi & RAM Heap)
         print_system_health();

         // 1) Đọc sensor
         t2 = task_i2c('T');
         h2 = task_i2c('H');
         int wlevel_mqtt = get_level(14); // Đọc mức nước
         uint32_t current_pump_pwm = pump_pwm_get_duty();

         // 2) Gửi MQTT Telemetry
         char data[512];
         char alert_fields[200] = "";
         if (t2 > TEMP_THRESHOLD) {
             snprintf(alert_fields, sizeof(alert_fields), ", \"alert_type\": \"TEMP_THRESHOLD\", \"alert_title\": \"⚠️ CẢNH BÁO NHIỆT ĐỘ CAO\", \"alert_msg\": \"Nhiet do vuot nguong: %.2f *C (> 30.0 *C)!\", \"alert_level\": \"warning\"", t2);
         } else if (h2 > HUM_THRESHOLD) {
             snprintf(alert_fields, sizeof(alert_fields), ", \"alert_type\": \"HUM_THRESHOLD\", \"alert_title\": \"⚠️ CẢNH BÁO ĐỘ ẨM CAO\", \"alert_msg\": \"Do am vuot nguong: %.2f %% (> 70.0 %%)!\", \"alert_level\": \"warning\"", h2);
         }

         snprintf(data, sizeof(data), "{\"tem\": %.2f, \"hum\": %.2f, \"water\": %d, \"pump_pwm\": %" PRIu32 ", \"cmd_ack\": \"OK\", \"cmd_status\": \"Da nhan lenh tu website\", \"pump_status\": \"Dang hoat dong\"%s}", t2, h2, wlevel_mqtt, current_pump_pwm, alert_fields);
         
         static int wifi_mqtt_fail_count = 0;
         static bool force_sim_mode = false;
         static bool mqtt_wifi_started = false;
         static int wifi_reconnect_counter = 0;

         if (is_wifi_connected_status() && !force_sim_mode) {
             if (!mqtt_wifi_started) {
                 ESP_LOGI(TAG, "Wi-Fi connected! Starting standard Wi-Fi MQTT Client...");
                 connect_mqtt(URI, PORT, USERNAME);
                 mqtt_wifi_started = true;
             }
             ESP_LOGI(TAG, "[Wi-Fi Mode] Sending MQTT Telemetry via Wi-Fi...");
             int res = mqtt_send_task(TOPIC, data);
             if (res < 0) {
                 wifi_mqtt_fail_count++;
                 ESP_LOGW(TAG, "Wi-Fi MQTT send failed (%d/3 attempts).", wifi_mqtt_fail_count);
                 if (wifi_mqtt_fail_count >= 3) {
                     ESP_LOGE(TAG, "Wi-Fi MQTT failed 3 consecutive times! Auto-activating 4G SIM Fallback Mode.");
                     stop_mqtt();
                     mqtt_wifi_started = false;
                     force_sim_mode = true;
                 }
             } else {
                 wifi_mqtt_fail_count = 0;
             }
         }

         if (!is_wifi_connected_status() || force_sim_mode) {
             ESP_LOGW(TAG, "[4G-SIM Fallback Mode] Sending MQTT Telemetry via SIM 4G...");
             send_mqtt_4g(SERVER_IP, PORT, USERNAME, TOPIC, data);

             // Định kỳ mỗi 3 chu kỳ (30 giây), tự động thử cố gắng kết nối lại Wi-Fi trong nền
             wifi_reconnect_counter++;
             if (wifi_reconnect_counter >= 3) {
                 wifi_reconnect_counter = 0;
                 ESP_LOGI(TAG, "[Wi-Fi Auto-Reconnect] Attempting background Wi-Fi reconnection...");
                 if (try_reconnect_wifi() == ESP_OK) {
                     ESP_LOGI(TAG, "✅ [Wi-Fi Restored] Wi-Fi reconnected successfully! Automatically switching back from 4G SIM to Wi-Fi Mode.");
                     force_sim_mode = false;
                     wifi_mqtt_fail_count = 0;
                     if (!mqtt_wifi_started) {
                         connect_mqtt(URI, PORT, USERNAME);
                         mqtt_wifi_started = true;
                     }
                 }
             }
         }
 
         // 3) Cảnh báo nhiệt độ (Gửi SMS 4G + Gọi điện + Email, chống spam 15 phút)
         if (t2 > TEMP_THRESHOLD) {
             if (!temp_alert_sent || temp_alert_counter >= 90) {
                 char alert_msg[128];
                 snprintf(alert_msg, sizeof(alert_msg), "CANH BAO: Nhiet do vuot nguong! Hien tai: %.2f *C", t2);
                 send_sms(NUM_PHONE, alert_msg);
                 make_call(NUM_PHONE); // Tự động quay số gọi điện thoại đổ chuông 15s
                 email_alert_t alert = {"Temperature Alert", "Nhiet do vuot nguong an toan!"};
                 xQueueSend(emailQueue, &alert, 0);
                 temp_alert_sent = true;
                 temp_alert_counter = 0;
             } else {
                 temp_alert_counter++;
             }
         } else {
             temp_alert_sent = false;
             temp_alert_counter = 0;
         }

         // 4) Cảnh báo độ ẩm (Gửi SMS 4G + Email, chống spam 15 phút)
         if (h2 > HUM_THRESHOLD) {
             if (!hum_alert_sent || hum_alert_counter >= 90) {
                 char alert_msg[128];
                 snprintf(alert_msg, sizeof(alert_msg), "CANH BAO: Do am vuot nguong! Hien tai: %.2f %%", h2);
                 send_sms(NUM_PHONE, alert_msg);
                 email_alert_t alert = {"Humidity Alert", "Do am vuot nguong an toan!"};
                 xQueueSend(emailQueue, &alert, 0);
                 hum_alert_sent = true;
                 hum_alert_counter = 0;
             } else {
                 hum_alert_counter++;
             }
         } else {
             hum_alert_sent = false;
             hum_alert_counter = 0;
         }

         // 5) Đếm để POST HTTP mỗi 6 lần (6×10s = 60s)
         http_counter++;
         if (http_counter >= 6) {
             int wlevel = get_level(14);
             if (http_post_telemetry(t2, h2, wlevel) != ESP_OK) {
                 ESP_LOGW(TAG, "Failed to POST telemetry");
             }
             http_counter = 0;
         }

         // 6) Delay 10s
         vTaskDelay(pdMS_TO_TICKS(10000));
     }
 }
 
 //--------------------------------------------------------------------------------
 // Callback UART để gửi SMS khi có lệnh "check"
 //--------------------------------------------------------------------------------
 void process_mess(char *c) {
     if (strstr(c, "check") || strstr(c, "Check") || strstr(c, "CHECK")) {
         t2 = task_i2c('T');
         h2 = task_i2c('H');
         sprintf(cmd, "temperature: %.2f *C\nhumidity: %.2f %%", t2, h2);
         send_sms(NUM_PHONE, cmd);
     }
 }
 
 //--------------------------------------------------------------------------------
 // Task đọc mức nước, tự động bật máy bơm khi nước >= 1, tắt sau 5 phút khi nước = 0
 // Gửi SMS, Gọi Điện Thoại, Email và phát thông báo khẩn cấp lên Web qua MQTT
 //--------------------------------------------------------------------------------
 void sensor(void* arg) {
    int water_level;
    int alert_counter = 0;
    int water_off_timer = 0;
    bool auto_pump_active = false;

    // Đợi 10 giây cho Module SIM 4G hoàn tất đăng ký mạng viễn thông trước khi bắt đầu quét cảnh báo
    vTaskDelay(pdMS_TO_TICKS(10000));

    while (1) {
        water_level = get_level(14);
        if (water_level >= WATER_THRESHOLD) {
            // 1. Khi nước chạm ngưỡng 1: Tự động BẬT máy bơm 100% PWM và bắn thông báo lên Web
            if (!auto_pump_active) {
                auto_pump_active = true;
                water_off_timer = 300; // Thiết lập đếm lùi 5 phút (300 giây)
                pump_pwm_set_duty(255);
                ESP_LOGW(TAG, "🚨 [AUTO PUMP] Water level = %d! Auto-starting pump at 100%% PWM...", water_level);

                // Bắn gói tin MQTT cảnh báo khẩn cấp lên Web
                char alert_payload[384];
                snprintf(alert_payload, sizeof(alert_payload),
                    "{\"tem\": %.2f, \"hum\": %.2f, \"water\": %d, \"pump_pwm\": 255, \"cmd_ack\": \"OK\", \"cmd_status\": \"Tu dong BAT may bom (Muc nuoc = 1)\", \"pump_status\": \"CANH BAO NGUY HIEM: Muc nuoc = 1! May bom da tu dong BAT 100%% cong suat!\", \"alert_type\": \"WATER_BREACH\", \"alert_title\": \"🚨 CẢNH BÁO MỰC NƯỚC (MỨC 1)\", \"alert_msg\": \"Phat hien ngap nuoc (Muc 1)! May bom da tu dong BAT 100%% cong suat de xa nuoc.\", \"alert_level\": \"danger\"}",
                    t2, h2, water_level);
                if (is_wifi_connected_status()) {
                    mqtt_send_task(TOPIC, alert_payload);
                } else {
                    send_mqtt_4g(SERVER_IP, PORT, USERNAME, TOPIC, alert_payload);
                }
            } else {
                // Nếu đang chạy mà nước vẫn là 1 -> Luôn duy trì bộ đếm ở mức 300 giây
                water_off_timer = 300;
            }

            if (!water_alert_sent || alert_counter >= 900) { // 900 lần lặp x 1s = 15 phút (900s)
                ESP_LOGW(TAG, "WATER BREACH DETECTED: %d! Sending 4G SMS + Voice Call alert...", water_level);
                char alert_msg[128];
                snprintf(alert_msg, sizeof(alert_msg), "CANH BAO: Muc nuoc vuot nguong! Muc hien tai: %d. May bom da tu dong bat 100%%.", water_level);
                send_sms(NUM_PHONE, alert_msg);
                make_call(NUM_PHONE); // Tự động quay số gọi điện thoại đổ chuông 15s
                email_alert_t alert = {
                    .subject = "Water Level Alert",
                    .message = "Canh bao: Muc nuoc da vuot nguong an toan (Muc 1)! May bom da duoc he thong tu dong kich hoat 100% cong suat."
                };
                xQueueSend(emailQueue, &alert, 0);
                water_alert_sent = true;
                alert_counter = 0;
            } else {
                alert_counter++;
            }
        } else {
            // Mực nước đã về 0
            water_alert_sent = false;
            alert_counter = 0;

            if (auto_pump_active) {
                if (water_off_timer > 0) {
                    water_off_timer--;
                    if (water_off_timer % 30 == 0 || water_off_timer <= 5) {
                        ESP_LOGI(TAG, "⏳ [AUTO PUMP] Water level is 0. Pump will turn off in %d seconds (5 mins cooldown)...", water_off_timer);
                    }
                } else {
                    // Đã hết 5 phút (300s) kể từ khi nước về 0 -> Tự động TẮT máy bơm và thông báo lên Web
                    auto_pump_active = false;
                    pump_pwm_set_duty(0);
                    ESP_LOGI(TAG, "✅ [AUTO PUMP] 5 minutes passed with water = 0. Auto-stopped pump!");

                    char clear_payload[384];
                    snprintf(clear_payload, sizeof(clear_payload),
                        "{\"tem\": %.2f, \"hum\": %.2f, \"water\": 0, \"pump_pwm\": 0, \"cmd_ack\": \"OK\", \"cmd_status\": \"Tu dong TAT may bom sau 5 phut muc nuoc ve 0\", \"pump_status\": \"Muc nuoc da an toan ve 0. May bom da tu dong tat sau 5 phut duy tri.\", \"alert_type\": \"WATER_RESTORED\", \"alert_title\": \"✅ MỰC NƯỚC ĐÃ VỀ 0 - AN TOÀN\", \"alert_msg\": \"Muc nuoc da ve muc an toan (0). May bom da tu dong TAT sau 5 phut duy tri xa nuoc.\", \"alert_level\": \"success\"}",
                        t2, h2);
                    if (is_wifi_connected_status()) {
                        mqtt_send_task(TOPIC, clear_payload);
                    } else {
                        send_mqtt_4g(SERVER_IP, PORT, USERNAME, TOPIC, clear_payload);
                    }
                }
            }
        }
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
}
 
 //--------------------------------------------------------------------------------
 // app_main
 //--------------------------------------------------------------------------------
 void app_main() {
     init(EN);
     set_level(EN, 1);
     
     // Khởi tạo PWM cho máy bơm trên chân IO26 (Mặc định ở mức thấp nhất: 0)
     pump_pwm_init();
    
     //Khởi tạo queue cho email
     emailQueue = xQueueCreate(10, sizeof(email_alert_t));
     // Tăng stack size cho email_task lên 8192 (SMTP + SSL tốn nhiều stack)
     xTaskCreate(email_task, "email_task", 8192, NULL, 5, NULL);
 
     //Khởi tạo các module theo thứ tự
     init_input(14);
     i2c_master_init();

     //Đăng ký callback trước khi khởi tạo module sim
     call_back_uart(&process_mess);
     //Khởi tạo module sim với callback process_mess
     module_sim(process_mess);

     connect_wifi();
 
    if (!is_wifi_connected_status()) {
        ESP_LOGW(TAG, "Wi-Fi not connected at boot. Using 4G SIM fallback mode for MQTT telemetry.");
    }

     xTaskCreate(send_mqtt, "send_mqtt", 4096, NULL, 1, NULL);
     xTaskCreate(sensor,    "sensor",    8192, NULL, 2, NULL);
 }