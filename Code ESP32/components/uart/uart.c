#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include "esp_log.h"
#include "driver/uart.h"
#include "driver/gpio.h" // Thêm thư viện GPIO
#include "uart.h"

#define SIM_UART_NUM UART_NUM_1     // Sử dụng UART1 cho module SIM
#define UART_SIM_TX_PIN (17)   // TX của ESP32 nối với RX của module SIM
#define UART_SIM_RX_PIN (16)   // RX của ESP32 nối với TX của module SIM
#define SIM_PWR_PIN     (15)   // Chân POWER ENABLE (IO15 - DC DC Power)
#define SIM_DTR_PIN     (4)    // Chân DTR (IO4) - Không dùng để Reset
#define UART_SIM_BAUD_RATE (115200) // Baud rate của SIM A7680C

#define BUF_SIZE (1024)

static const char *TAG = "SIM_A7680C";
func_ptr isr1 = NULL;

// Hàm Power Cycle cho Module SIM (Tắt nguồn rồi bật lại)
// Theo quy trình chuẩn: Tắt -> Bật -> Chờ khởi động
void SIM_reset() {
    ESP_LOGW(TAG, "Process: SIM_reset (Power Cycle)...");
    
    // Cấu hình chân PWR (IO15)
    gpio_config_t io_conf = {
        .pin_bit_mask = (1ULL << SIM_PWR_PIN),
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE
    };
    gpio_config(&io_conf);

    // B1: Tắt nguồn (Low) nếu đang bật
    gpio_set_level(SIM_PWR_PIN, 0); 
    vTaskDelay(pdMS_TO_TICKS(1000)); 

    // B2: Bật nguồn (High) - Kích hoạt LDO/DC-DC
    gpio_set_level(SIM_PWR_PIN, 1); 
    ESP_LOGI(TAG, "SIM Power ON. Waiting 10s for boot...");
    
    // B3: Đợi module khởi động hoàn toàn (Quan trọng)
    vTaskDelay(pdMS_TO_TICKS(10000)); 
}


// Gửi lệnh AT đến module SIM
void send_at_command(const char *command) {
    uart_write_bytes(SIM_UART_NUM, command, strlen(command));
    uart_write_bytes(SIM_UART_NUM, "\r\n", 2);
    ESP_LOGI(TAG, "Sent command: %s", command);
    vTaskDelay(pdMS_TO_TICKS(1000)); // Chờ module xử lý
}
void make_call(const char *phone_number) {
    char command[32];
    snprintf(command, sizeof(command), "ATD%s;", phone_number);
    ESP_LOGI(TAG, "Sent command: %s", command);
    uart_write_bytes(SIM_UART_NUM, command, strlen(command));
    uart_write_bytes(SIM_UART_NUM, "\r\n", 2);
    //ESP_LOGI(TAG, "Sent command: %s", command);
    vTaskDelay(pdMS_TO_TICKS(500));
}
void send_sms(const char *phone_number, const char *message) {
    send_at_command("AT+CMGF=1");
    // Thiết lập số điện thoại người nhận
    char cmd[50];
    snprintf(cmd, sizeof(cmd), "AT+CMGS=\"%s\"", phone_number);
    send_at_command(cmd);

    // Gửi nội dung tin nhắn
    uart_write_bytes(SIM_UART_NUM, message, strlen(message));
    uart_write_bytes(SIM_UART_NUM, "\x1A", 1); // Ký tự Ctrl+Z để kết thúc tin nhắn

    ESP_LOGI(TAG, "SMS sent to %s: %s", phone_number, message);
}
// Xử lý phản hồi từ module SIM
void process_sms_response(const char *response) {
    ESP_LOGI(TAG, "SMS Response: %s", response);

    // Kiểm tra nếu có tiêu đề tin nhắn SMS (+CMT:)
    char *cmt_ptr = strstr(response, "+CMT:");
    if (cmt_ptr != NULL) {
        char phone_number[32] = {0};
        char message[128] = {0};

        // Trích xuất số điện thoại nằm giữa cặp dấu ngoặc kép đầu tiên
        char *p1 = strchr(cmt_ptr, '"');
        if (p1 != NULL) {
            char *p2 = strchr(p1 + 1, '"');
            if (p2 != NULL) {
                int p_len = p2 - (p1 + 1);
                if (p_len > 0 && p_len < sizeof(phone_number)) {
                    strncpy(phone_number, p1 + 1, p_len);
                    phone_number[p_len] = '\0';
                }
            }
        }

        // Tìm ký tự xuống dòng '\n' để lấy dòng nội dung tin nhắn phía dưới tiêu đề +CMT:
        char *line2 = strchr(cmt_ptr, '\n');
        if (line2 != NULL) {
            line2++; // Chuyển sang đầu dòng nội dung
            // Đọc dòng nội dung, loại bỏ \r và \n ở cuối
            int msg_idx = 0;
            while (*line2 != '\0' && *line2 != '\r' && *line2 != '\n' && msg_idx < sizeof(message) - 1) {
                message[msg_idx++] = *line2++;
            }
            message[msg_idx] = '\0';
        }

        ESP_LOGI(TAG, "Received SMS from: %s", phone_number);
        ESP_LOGI(TAG, "Message: %s", message);

        send_at_command("AT+CMGD=1,4");

        if (isr1 != NULL && strlen(message) > 0) {
            isr1(message);
        }
    }
}

// Task nhận dữ liệu từ module SIM
void rx_task(void *arg) {
    uint8_t* data = (uint8_t*) malloc(BUF_SIZE);
    while (1) {
        int len = uart_read_bytes(SIM_UART_NUM, data, BUF_SIZE - 1, pdMS_TO_TICKS(1000));
        if (len > 0) {
            data[len] = '\0'; // Kết thúc chuỗi
            ESP_LOGI(TAG, "Received: %s", data);

            // Nếu phát hiện +CMT: nhưng dữ liệu chưa có dấu xuống dòng chứa nội dung tin nhắn,
            // đợi thêm 300ms để đọc nốt phần nội dung SMS bị phân mảnh.
            if (strstr((char*)data, "+CMT:") != NULL && strchr((char*)data, '\n') == strrchr((char*)data, '\n')) {
                vTaskDelay(pdMS_TO_TICKS(300));
                int len2 = uart_read_bytes(SIM_UART_NUM, data + len, BUF_SIZE - 1 - len, pdMS_TO_TICKS(500));
                if (len2 > 0) {
                    len += len2;
                    data[len] = '\0';
                    ESP_LOGI(TAG, "Accumulated SMS data: %s", data);
                }
            }

            process_sms_response((char*) data);
        }
    }
    free(data);
}

//Kiểm tra phản hồi AT command
static bool wait_for_ok(int timeout_ms) {
    uint8_t data[128];
    int len = uart_read_bytes(SIM_UART_NUM, data, sizeof(data)-1, pdMS_TO_TICKS(timeout_ms));
    if (len > 0) {
        data[len] = 0;
        return strstr((char*)data, "OK") != NULL;
    }
    return false;
}

void module_sim(void) {
    // 1. Reset & Power Up SIM trước khi làm gì khác
    SIM_reset();

    // 2. Cấu hình UART
    const uart_config_t uart_config = {
        .baud_rate = UART_SIM_BAUD_RATE,
        .data_bits = UART_DATA_8_BITS,
        .parity = UART_PARITY_DISABLE,
        .stop_bits = UART_STOP_BITS_1,
        .flow_ctrl = UART_HW_FLOWCTRL_DISABLE
    };
    
    ESP_ERROR_CHECK(uart_param_config(SIM_UART_NUM, &uart_config));
    ESP_ERROR_CHECK(uart_set_pin(SIM_UART_NUM, UART_SIM_TX_PIN, UART_SIM_RX_PIN, 
                                UART_PIN_NO_CHANGE, UART_PIN_NO_CHANGE));
    ESP_ERROR_CHECK(uart_driver_install(SIM_UART_NUM, BUF_SIZE, 0, 0, NULL, 0));

    // 3. Sync - Gửi lệnh AT để kiểm tra kết nối (Thử 10 lần)
    bool detected = false;
    for (int i = 0; i < 10; i++) {
        send_at_command("AT");
        if (wait_for_ok(1000)) {
            ESP_LOGI(TAG, "Sync: Module SIM Detected!");
            detected = true;
            break;
        }
        ESP_LOGW(TAG, "Syncing... (%d/10)", i+1);
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
    
    if (!detected) {
        ESP_LOGE(TAG, "CRITICAL: SIM Module not responding after Reset!");
        return; // Dừng lại nếu hardware lỗi
    }

    // 4. Tắt Echo
    send_at_command("ATE0"); 
    wait_for_ok(1000);

    // 5. Lấy Info Module
    send_at_command("AT+CGMM"); // Model
    vTaskDelay(pdMS_TO_TICKS(500));
    send_at_command("AT+CGSN"); // IMEI
    vTaskDelay(pdMS_TO_TICKS(500));
    
    // 6. Kiểm tra sóng (Loop 20 lần như mẫu)
    ESP_LOGI(TAG, "Checking Signal Quality...");
    int rssi = 99, ber = 99;
    for (int i = 0; i < 20; i++) {
        // Gửi lệnh check signal
        uint8_t data[128];
        uart_flush(SIM_UART_NUM); // Clear buffer cũ
        uart_write_bytes(SIM_UART_NUM, "AT+CSQ\r\n", 8);
        
        // Đọc phản hồi thủ công để parse
        int len = uart_read_bytes(SIM_UART_NUM, data, sizeof(data)-1, pdMS_TO_TICKS(2000));
        if (len > 0) {
            data[len] = 0;
            char *pos = strstr((char*)data, "+CSQ:");
            if (pos) {
                sscanf(pos, "+CSQ: %d,%d", &rssi, &ber);
                ESP_LOGI(TAG, "Signal: rssi=%d, ber=%d", rssi, ber);
                if (rssi != 99 && rssi != 0) {
                    ESP_LOGI(TAG, "Signal OK!");
                    break; 
                }
            }
        }
        vTaskDelay(pdMS_TO_TICKS(1000));
    }

    // 7. Cấu hình SMS
    send_at_command("AT+CMGF=1");  // Text mode
    vTaskDelay(pdMS_TO_TICKS(500));
    send_at_command("AT+CNMI=2,2,0,0,0");  // New msg indication
    vTaskDelay(pdMS_TO_TICKS(500));
    send_at_command("AT+CMGD=1,4");  // Xóa SMS cũ
    vTaskDelay(pdMS_TO_TICKS(1000));

    // 8. Tạo task nhận dữ liệu
    xTaskCreate(rx_task, "rx_task", 4096, NULL, 3, NULL);
}

void call_back_uart(void* f){
    isr1 = f;
}