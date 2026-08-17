#include <stdio.h>
#include <string.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/semphr.h"
#include "driver/uart.h"
#include "driver/gpio.h"
#include "esp_log.h"

#include "uart.h"

// CẤU HÌNH SƠ ĐỒ CHÂN KIT TDM2402 (ESP32 + SIM A7680C)
#define SIM_UART_NUM        UART_NUM_1     // UART1
#define UART_SIM_TX_PIN     (17)           // ESP32 TX (GPIO17) -> SIM RX
#define UART_SIM_RX_PIN     (16)           // ESP32 RX (GPIO16) -> SIM TX
#define SIM_PWR_PIN         (15)           // Chân PWRKEY / Enable (IO15 trên Kit TDM2402)
#define SIM_PWR_ALT_PIN     (4)            // Chân PWRKEY phụ (IO4)
#define UART_SIM_BAUD_RATE  (115200)       // Baud Rate 115200

#define BUF_SIZE            (1024)

static const char *TAG = "SIM_A7680C";
func_ptr isr1 = NULL;
static SemaphoreHandle_t s_uart_mutex = NULL;

// Hàm kích nguồn SIM theo chuẩn LinhKienThuDuc (IO15 LOW, chờ 8s)
void SIM_reset() {
    ESP_LOGW(TAG, "Process: SIM_reset (Power Enable IO15 LOW)...");
    
    gpio_config_t io_conf = {
        .pin_bit_mask = (1ULL << SIM_PWR_PIN),
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE
    };
    gpio_config(&io_conf);

    // Kéo IO15 xuống LOW để kích nguồn module SIM A7680C (Theo chuẩn linhkienthuduc)
    gpio_set_level(SIM_PWR_PIN, 0); 
    
    ESP_LOGI(TAG, "IO15 set to LOW. Waiting 8s for SIM module to power on...");
    vTaskDelay(pdMS_TO_TICKS(8000)); 
}

// Gửi lệnh AT đến module SIM
void send_at_command(const char *command) {
    uart_flush_input(SIM_UART_NUM);
    uart_write_bytes(SIM_UART_NUM, command, strlen(command));
    uart_write_bytes(SIM_UART_NUM, "\r\n", 2);
    ESP_LOGI(TAG, "Sent command: %s", command);
    vTaskDelay(pdMS_TO_TICKS(300));
}

// Chờ phản hồi "OK" hoặc trạng thái thành công từ module SIM
int wait_for_ok(uint32_t timeout_ms) {
    uint8_t data[BUF_SIZE];
    int length = 0;
    uint32_t elapsed = 0;

    while (elapsed < timeout_ms) {
        int rx_bytes = uart_read_bytes(SIM_UART_NUM, data + length, BUF_SIZE - length - 1, pdMS_TO_TICKS(100));
        if (rx_bytes > 0) {
            length += rx_bytes;
            data[length] = '\0';
            ESP_LOGI(TAG, "SIM RX: %s", (char*)data);
            if (strstr((char *)data, "OK") != NULL || 
                strstr((char *)data, "PB DONE") != NULL || 
                strstr((char *)data, "+CPIN: READY") != NULL ||
                strstr((char *)data, "+CMQTTCONNECT: 0,0") != NULL ||
                strstr((char *)data, "+NETOPEN: 1") != NULL ||
                strstr((char *)data, "+NETOPEN: 0") != NULL ||
                strstr((char *)data, "+CMQTTSTART: 1") != NULL ||
                strstr((char *)data, "+CMQTTSTART: 0") != NULL ||
                strstr((char *)data, "+CGATT: 1") != NULL ||
                strstr((char *)data, ">") != NULL) {
                return 1;
            }
        }
        elapsed += 100;
    }
    return 0;
}

static bool s_sim_card_ready = false;

bool is_sim_inserted(void) {
    return s_sim_card_ready;
}

static bool check_sim_card_status(uint32_t timeout_ms) {
    uint8_t data[BUF_SIZE];
    int length = 0;
    uint32_t elapsed = 0;
    send_at_command("AT+CPIN?");
    while (elapsed < timeout_ms) {
        int rx_bytes = uart_read_bytes(SIM_UART_NUM, data + length, BUF_SIZE - length - 1, pdMS_TO_TICKS(100));
        if (rx_bytes > 0) {
            length += rx_bytes;
            data[length] = '\0';
            ESP_LOGI(TAG, "SIM RX: %s", (char*)data);
            if (strstr((char *)data, "+CPIN: READY") != NULL) {
                s_sim_card_ready = true;
                ESP_LOGI(TAG, "✅ Physical SIM Card Detected & READY!");
                return true;
            }
            if (strstr((char *)data, "not inserted") != NULL || strstr((char *)data, "ERROR") != NULL) {
                s_sim_card_ready = false;
                ESP_LOGE(TAG, "❌ KHÔNG PHÁT HIỆN THẺ SIM TRONG KHAY SIM A7680C!");
                return false;
            }
        }
        elapsed += 100;
    }
    s_sim_card_ready = false;
    return false;
}

// Khởi tạo UART cho SIM A7680C
void init_uart_with_baud(int baud_rate) {
    if (s_uart_mutex == NULL) {
        s_uart_mutex = xSemaphoreCreateRecursiveMutex();
    }

    uart_config_t uart_config = {
        .baud_rate = baud_rate,
        .data_bits = UART_DATA_8_BITS,
        .parity    = UART_PARITY_DISABLE,
        .stop_bits = UART_STOP_BITS_1,
        .flow_ctrl = UART_HW_FLOWCTRL_DISABLE,
        .source_clk = UART_SCLK_DEFAULT,
    };

    uart_driver_delete(SIM_UART_NUM);
    ESP_ERROR_CHECK(uart_driver_install(SIM_UART_NUM, BUF_SIZE * 2, 0, 0, NULL, 0));
    ESP_ERROR_CHECK(uart_param_config(SIM_UART_NUM, &uart_config));
    ESP_ERROR_CHECK(uart_set_pin(SIM_UART_NUM, UART_SIM_TX_PIN, UART_SIM_RX_PIN, UART_PIN_NO_CHANGE, UART_PIN_NO_CHANGE));

    ESP_LOGI(TAG, "UART1 initialized at %d baud for SIM A7680C (TX: %d, RX: %d)", baud_rate, UART_SIM_TX_PIN, UART_SIM_RX_PIN);
}

void init_uart() {
    init_uart_with_baud(UART_SIM_BAUD_RATE);
}

// Gửi tin nhắn SMS qua SIM A7680C (Được bảo vệ bằng Mutex độc quyền)
void send_sms(const char *phone_number, const char *message) {
    if (!s_sim_card_ready) {
        ESP_LOGW(TAG, "Khay SIM trống (chưa cắm thẻ SIM). Bỏ qua gửi tin nhắn SMS.");
        return;
    }
    ESP_LOGI(TAG, "Starting SMS task to %s...", phone_number);

    // Chiếm Mutex độc quyền để rx_task không cướp dữ liệu UART
    if (s_uart_mutex != NULL) {
        if (xSemaphoreTakeRecursive(s_uart_mutex, pdMS_TO_TICKS(10000)) != pdTRUE) {
            ESP_LOGE(TAG, "UART mutex busy/timeout for SMS!");
            return;
        }
    }

    // Xả sạch bộ đệm UART trước khi gửi
    uart_flush_input(SIM_UART_NUM);
    vTaskDelay(pdMS_TO_TICKS(100));

    bool text_mode_ok = false;
    for (int retry = 0; retry < 3; retry++) {
        uart_flush_input(SIM_UART_NUM);
        send_at_command("AT+CMGF=1");
        if (wait_for_ok(2000)) {
            text_mode_ok = true;
            break;
        }
        vTaskDelay(pdMS_TO_TICKS(500));
    }

    if (!text_mode_ok) {
        ESP_LOGE(TAG, "Failed to set text mode (AT+CMGF=1)");
        if (s_uart_mutex != NULL) {
            xSemaphoreGiveRecursive(s_uart_mutex);
        }
        return;
    }

    send_at_command("AT+CSCS=\"GSM\"");
    wait_for_ok(1500);

    char command[64];
    snprintf(command, sizeof(command), "AT+CMGS=\"%s\"", phone_number);
    uart_flush_input(SIM_UART_NUM);
    send_at_command(command);
    vTaskDelay(pdMS_TO_TICKS(500));

    uart_write_bytes(SIM_UART_NUM, message, strlen(message));
    uint8_t ctrl_z = 26; // Ctrl+Z
    uart_write_bytes(SIM_UART_NUM, &ctrl_z, 1);
    
    ESP_LOGI(TAG, "SMS payload sent, waiting confirmation...");
    if (wait_for_ok(10000)) {
        ESP_LOGI(TAG, "SMS sent successfully to %s!", phone_number);
    } else {
        ESP_LOGE(TAG, "SMS sending timeout/failed!");
    }

    // Trả lại Mutex cho rx_task
    if (s_uart_mutex != NULL) {
        xSemaphoreGiveRecursive(s_uart_mutex);
    }
}

// Thực hiện cuộc gọi
void make_call(const char *phone_number) {
    if (!s_sim_card_ready) {
        ESP_LOGW(TAG, "Khay SIM trống. Bỏ qua cuộc gọi.");
        return;
    }
    ESP_LOGI(TAG, "Initiating call to %s...", phone_number);

    if (s_uart_mutex != NULL) {
        if (xSemaphoreTakeRecursive(s_uart_mutex, pdMS_TO_TICKS(10000)) != pdTRUE) {
            ESP_LOGE(TAG, "UART mutex busy/timeout for Call!");
            return;
        }
    }

    char command[64];
    snprintf(command, sizeof(command), "ATD%s;", phone_number);
    send_at_command(command);

    if (wait_for_ok(5000)) {
        ESP_LOGI(TAG, "Call ringing... Will hang up after 15s");
        vTaskDelay(pdMS_TO_TICKS(15000)); // Đổ chuông 15s
        
        ESP_LOGI(TAG, "Hanging up call...");
        send_at_command("ATH");
        wait_for_ok(3000);
    } else {
        ESP_LOGE(TAG, "Failed to initiate call!");
    }

    if (s_uart_mutex != NULL) {
        xSemaphoreGiveRecursive(s_uart_mutex);
    }
}

// Task đọc UART từ SIM (Sử dụng Mutex để không tranh chấp với lệnh AT)
static void rx_task(void *arg) {
    uint8_t data[BUF_SIZE];
    while (1) {
        if (s_uart_mutex != NULL && xSemaphoreTakeRecursive(s_uart_mutex, pdMS_TO_TICKS(50)) == pdTRUE) {
            int rx_bytes = uart_read_bytes(SIM_UART_NUM, data, BUF_SIZE - 1, pdMS_TO_TICKS(50));
            if (rx_bytes > 0) {
                data[rx_bytes] = '\0';
                ESP_LOGI(TAG, "UART RX (%d bytes): %s", rx_bytes, data);
                
                // Gọi callback xử lý dữ liệu cho cả tin nhắn SMS (+CMT) lẫn cuộc gọi (RING)
                if (isr1 != NULL) {
                    isr1((char*)data);
                }
            }
            xSemaphoreGiveRecursive(s_uart_mutex);
        }
        vTaskDelay(pdMS_TO_TICKS(50));
    }
}

void call_back_uart(void* f) {
    isr1 = (func_ptr)f;
}

// Hàm khởi tạo module SIM siêu tốc (Giữ 8s bật nguồn phần cứng, check AT siêu ngắn gọn)
void module_sim(func_ptr func) {
    isr1 = func;
    init_uart_with_baud(115200);

    // Giữ nguyên 8s bật nguồn phần cứng (IO15 LOW)
    SIM_reset();

    bool detected = false;

    // Check AT siêu tốc (thử tối đa 3 lần, timeout 300ms)
    for (int i = 0; i < 3; i++) {
        send_at_command("AT");
        if (wait_for_ok(300)) {
            ESP_LOGI(TAG, "SIM A7680C Hardware Module is ONLINE!");
            detected = true;
            break;
        }
        vTaskDelay(pdMS_TO_TICKS(150));
    }

    if (!detected) {
        ESP_LOGE(TAG, "SIM A7680C not responding to AT!");
        return;
    }

    // Tắt Echo
    send_at_command("ATE0");
    wait_for_ok(300);

    // Kiểm tra thẻ SIM có cắm trong khay SIM không
    check_sim_card_status(500);

    if (s_sim_card_ready) {
        send_at_command("AT+CSQ");
        wait_for_ok(300);
    } else {
        ESP_LOGW(TAG, "⚠️ Phần cứng Module SIM hoạt động OK nhưng KHÔNG CÓ THẺ SIM trong khay.");
    }

    // Tạo task lắng nghe UART RX
    xTaskCreate(rx_task, "sim_rx_task", 4096, NULL, 5, NULL);
}

// Chờ phản hồi "+NETOPEN: 1" hoặc thành công từ module SIM
int wait_for_netopen(uint32_t timeout_ms) {
    uint8_t data[BUF_SIZE];
    int length = 0;
    uint32_t elapsed = 0;

    while (elapsed < timeout_ms) {
        int rx_bytes = uart_read_bytes(SIM_UART_NUM, data + length, BUF_SIZE - length - 1, pdMS_TO_TICKS(100));
        if (rx_bytes > 0) {
            length += rx_bytes;
            data[length] = '\0';
            ESP_LOGI(TAG, "SIM RX: %s", (char*)data);
            if (strstr((char *)data, "+NETOPEN: 1") != NULL || 
                strstr((char *)data, "+NETOPEN: 0,0") != NULL || 
                strstr((char *)data, "already opened") != NULL) {
                return 1;
            }
        }
        elapsed += 100;
    }
    return 0;
}

// Gửi MQTT Telemetry qua sóng 4G SIM A7680C khi không có Wi-Fi
bool send_mqtt_4g(const char *broker_ip, int port, const char *client_id, const char *topic, const char *payload) {
    if (!s_sim_card_ready) {
        ESP_LOGW(TAG, "[4G-SIM] Khay SIM trống (chưa cắm thẻ SIM). Bỏ qua gửi 4G MQTT.");
        return false;
    }
    ESP_LOGI(TAG, "[4G-SIM] Attempting 4G MQTT Publish to %s:%d...", broker_ip, port);
    
    if (s_uart_mutex != NULL) {
        if (xSemaphoreTakeRecursive(s_uart_mutex, pdMS_TO_TICKS(10000)) != pdTRUE) {
            ESP_LOGE(TAG, "UART mutex busy/timeout for 4G MQTT!");
            return false;
        }
    }
    uart_flush_input(SIM_UART_NUM);

    // Kiểm tra loại sóng 4G và nhà mạng
    send_at_command("AT+CPSI?");
    wait_for_ok(1000);

    // 1. Đính kèm mạng 4G GPRS/LTE Data (CGATT=1)
    send_at_command("AT+CGATT=1");
    wait_for_ok(2000);

    // 2. Cấu hình APN mạng 4G cho SIM Vinaphone (m3-world)
    send_at_command("AT+CGDCONT=1,\"IP\",\"m3-world\"");
    wait_for_ok(1500);

    // 3. Mở kết nối mạng 4G Data (NETOPEN) nếu chưa mở
    send_at_command("AT+NETOPEN?");
    if (!wait_for_netopen(1500)) {
        send_at_command("AT+NETOPEN");
        wait_for_netopen(5000);
    }
    
    // 4. Khởi tạo dịch vụ MQTT
    send_at_command("AT+CMQTTSTART");
    wait_for_ok(2000);
    
    // 5. Đặt Client ID (Cú pháp A7680C: AT+CMQTTACCQ=client_index, client_id, server_type)
    char at_cmd[256];
    snprintf(at_cmd, sizeof(at_cmd), "AT+CMQTTACCQ=0,\"%s\",0", client_id);
    send_at_command(at_cmd);
    wait_for_ok(2000);
    
    // 6. Kết nối tới Broker VPS (Cú pháp A7680C: AT+CMQTTCONNECT=client_index, server_uri, keep_alive, clean_session, username)
    snprintf(at_cmd, sizeof(at_cmd), "AT+CMQTTCONNECT=0,\"tcp://%s:%d\",60,1,\"%s\"", broker_ip, port, client_id);
    send_at_command(at_cmd);
    if (!wait_for_ok(15000)) {
        ESP_LOGE(TAG, "[4G-SIM] 4G MQTT Connect failed!");
        if (s_uart_mutex != NULL) {
            xSemaphoreGiveRecursive(s_uart_mutex);
        }
        return false;
    }
    
    // 7. Đặt Topic
    snprintf(at_cmd, sizeof(at_cmd), "AT+CMQTTTOPIC=0,%d", (int)strlen(topic));
    send_at_command(at_cmd);
    vTaskDelay(pdMS_TO_TICKS(300));
    uart_write_bytes(SIM_UART_NUM, topic, strlen(topic));
    wait_for_ok(2000);
    
    // 8. Đặt Payload (JSON)
    snprintf(at_cmd, sizeof(at_cmd), "AT+CMQTTPAYLOAD=0,%d", (int)strlen(payload));
    send_at_command(at_cmd);
    vTaskDelay(pdMS_TO_TICKS(300));
    uart_write_bytes(SIM_UART_NUM, payload, strlen(payload));
    wait_for_ok(2000);
    
    // 9. Publish dữ liệu
    send_at_command("AT+CMQTTPUB=0,1,60");
    bool success = wait_for_ok(5000);
    if (success) {
        ESP_LOGI(TAG, "[4G-SIM] 4G MQTT Telemetry Published successfully!");
    } else {
        ESP_LOGE(TAG, "[4G-SIM] 4G MQTT Publish failed!");
    }
    
    // 10. Ngắt kết nối MQTT để giải phóng tài nguyên SIM
    send_at_command("AT+CMQTTDISC=0,120");
    wait_for_ok(1000);
    send_at_command("AT+CMQTTREL=0");
    wait_for_ok(1000);
    send_at_command("AT+CMQTTSTOP");
    wait_for_ok(1000);

    if (s_uart_mutex != NULL) {
        xSemaphoreGiveRecursive(s_uart_mutex);
    }

    return success;
}