// wificon.c - Quản lý Wi-Fi 2 cấp (Private & Public) + BLE Provisioning + Flash NVS
#include "wificon.h"

#include <inttypes.h>
#include <string.h>

#include "freertos/event_groups.h"
#include "nvs.h"
#include "nvs_flash.h"

#include "wifi_provisioning/manager.h"
#include "wifi_provisioning/scheme_ble.h"

#define TAG "wificon"

#define NVS_NAMESPACE       "wifi_store"
#define KEY_PRIV_SSID       "p_ssid"
#define KEY_PRIV_PASS       "p_pass"
#define KEY_PUB_SSID        "s_ssid"
#define KEY_PUB_PASS        "s_pass"

#define DEFAULT_PRIV_SSID   "THIEN NHAN"
#define DEFAULT_PRIV_PASS   "0989004497"
#define DEFAULT_PUB_SSID    "Giangnam Coffee VN"
#define DEFAULT_PUB_PASS    ""

#define WIFI_CONNECTED_BIT BIT0
#define WIFI_FAIL_BIT      BIT1

static const int WIFI_RETRY_ATTEMPT = 3;
static int wifi_retry_count = 0;

static esp_netif_t *tutorial_netif = NULL;
static esp_event_handler_instance_t ip_event_handler;
static esp_event_handler_instance_t wifi_event_handler;
static EventGroupHandle_t s_wifi_event_group = NULL;

static bool ble_prov_active = false;
static bool s_ble_cred_recv = false;
static bool s_ble_connected = false;

// Event handler nhận thông tin Wi-Fi mới gửi qua BLE từ App Điện thoại
static void get_prov_event_handler(void *user_ctx, esp_event_base_t event_base,
                                    int32_t event_id, void *event_data)
{
    if (event_base == WIFI_PROV_EVENT) {
        switch (event_id) {
            case WIFI_PROV_START:
                ESP_LOGI(TAG, "BLE Provisioning STARTED! Open 'ESP BLE Provisioning' app on phone.");
                ESP_LOGI(TAG, "Search BLE Device Name: %s", PROV_BLE_DEV_NAME);
                s_ble_connected = true;
                break;
            case WIFI_PROV_CRED_RECV: {
                wifi_sta_config_t *wifi_sta_cfg = (wifi_sta_config_t *)event_data;
                ESP_LOGI(TAG, "Received Wi-Fi credentials via BLE!");
                ESP_LOGI(TAG, "SSID: %s", (char *)wifi_sta_cfg->ssid);
                
                // Lưu ngay Wi-Fi vừa nhận từ BLE vào NVS Flash làm Wi-Fi Private (Slot 1)
                save_wifi_credentials((char *)wifi_sta_cfg->ssid, (char *)wifi_sta_cfg->password, NULL, NULL);
                s_ble_cred_recv = true;
                break;
            }
            case WIFI_PROV_CRED_FAIL: {
                wifi_prov_sta_fail_reason_t *reason = (wifi_prov_sta_fail_reason_t *)event_data;
                ESP_LOGE(TAG, "Provisioning failed! Reason: %d", *reason);
                break;
            }
            case WIFI_PROV_CRED_SUCCESS:
                ESP_LOGI(TAG, "Provisioning Successful! Wi-Fi configured via BLE.");
                s_ble_cred_recv = true;
                break;
            case WIFI_PROV_END:
                ESP_LOGI(TAG, "BLE Provisioning Stopped.");
                wifi_prov_mgr_deinit();
                ble_prov_active = false;
                break;
            default:
                break;
        }
    }
}

void run_startup_ble_window(int initial_seconds)
{
    ESP_LOGI(TAG, "=================================================================");
    ESP_LOGI(TAG, "📱 KHỞI ĐỘNG CỬA SỔ BLE PROVISIONING (CHỜ %d GIÂY)", initial_seconds);
    ESP_LOGI(TAG, "📱 Mở App 'ESP BLE Provisioning' (Device: %s, PoP: pharma123) để đổi Wi-Fi...", PROV_BLE_DEV_NAME);
    ESP_LOGI(TAG, "=================================================================");

    start_ble_provisioning();

    s_ble_cred_recv = false;
    s_ble_connected = false;
    bool extended_timeout = false;
    int remaining = initial_seconds;

    while (remaining > 0) {
        vTaskDelay(pdMS_TO_TICKS(1000));
        remaining--;

        // 1) Nếu đã nhận xong Wi-Fi mới từ BLE -> Kết nối ngay lập tức!
        if (s_ble_cred_recv) {
            ESP_LOGI(TAG, "✅ Đã nhận xong Wi-Fi mới qua BLE! Đóng cửa sổ BLE và tiến hành kết nối...");
            break;
        }

        // 2) Nếu điện thoại vừa kết nối Bluetooth BLE trong 30s đầu -> Gia hạn thêm 30s nữa
        if (s_ble_connected && !extended_timeout) {
            extended_timeout = true;
            remaining += 30;
            ESP_LOGI(TAG, "📱 Phát hiện Điện thoại đã kết nối Bluetooth BLE! Tự động gia hạn thêm +30 giây để nhập mật khẩu (Thời gian còn lại: %d giây)...", remaining);
        }

        if (remaining % 5 == 0 && remaining > 0) {
            ESP_LOGI(TAG, "Cửa sổ Bluetooth BLE còn lại: %d giây...", remaining);
        }
    }

    ESP_LOGI(TAG, "=== KẾT THÚC CỬA SỔ BLUETOOTH. TIẾN HÀNH KẾT NỐI WI-FI/4G ===");
}

static bool s_is_wifi_connected = false;

bool is_wifi_connected_status(void)
{
    return s_is_wifi_connected;
}

static void ip_event_cb(void *arg, esp_event_base_t event_base, int32_t event_id, void *event_data)
{
    if (event_id == IP_EVENT_STA_GOT_IP) {
        wifi_retry_count = 0;
        s_is_wifi_connected = true;
        xEventGroupSetBits(s_wifi_event_group, WIFI_CONNECTED_BIT);
    }
}

static void wifi_event_cb(void *arg, esp_event_base_t event_base, int32_t event_id, void *event_data)
{
    switch (event_id) {
    case WIFI_EVENT_STA_START:
        ESP_LOGI(TAG, "Wi-Fi started, connecting...");
        esp_wifi_connect();
        break;
    case WIFI_EVENT_STA_CONNECTED:
        ESP_LOGI(TAG, "Wi-Fi connected successfully!");
        break;
    case WIFI_EVENT_STA_DISCONNECTED:
        ESP_LOGW(TAG, "Wi-Fi disconnected! Retrying...");
        s_is_wifi_connected = false;
        xEventGroupClearBits(s_wifi_event_group, WIFI_CONNECTED_BIT);
        if (wifi_retry_count < WIFI_RETRY_ATTEMPT) {
            wifi_retry_count++;
            esp_wifi_connect();
        } else {
            xEventGroupSetBits(s_wifi_event_group, WIFI_FAIL_BIT);
        }
        break;
    default:
        break;
    }
}

esp_err_t tutorial_init(void)
{
    esp_err_t ret = nvs_flash_init();
    if (ret == ESP_ERR_NVS_NO_FREE_PAGES || ret == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        nvs_flash_erase();
        ret = nvs_flash_init();
    }

    if (s_wifi_event_group == NULL) {
        s_wifi_event_group = xEventGroupCreate();
    }

    esp_netif_init();
    esp_event_loop_create_default();
    esp_wifi_set_default_wifi_sta_handlers();

    if (tutorial_netif == NULL) {
        tutorial_netif = esp_netif_create_default_wifi_sta();
    }

    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    esp_wifi_init(&cfg);

    esp_event_handler_instance_register(WIFI_EVENT, ESP_EVENT_ANY_ID, &wifi_event_cb, NULL, &wifi_event_handler);
    esp_event_handler_instance_register(IP_EVENT, ESP_EVENT_ANY_ID, &ip_event_cb, NULL, &ip_event_handler);

    return ret;
}

// Hàm đọc thông tin Wi-Fi Private & Public từ bộ nhớ Flash NVS
esp_err_t load_wifi_credentials(char *priv_ssid, size_t priv_ssid_len, char *priv_pass, size_t priv_pass_len,
                                char *pub_ssid, size_t pub_ssid_len, char *pub_pass, size_t pub_pass_len)
{
    nvs_handle_t my_handle;
    esp_err_t err = nvs_open(NVS_NAMESPACE, NVS_READONLY, &my_handle);
    if (err != ESP_OK) {
        ESP_LOGW(TAG, "NVS Flash empty! Loading default Wi-Fi credentials.");
        strncpy(priv_ssid, DEFAULT_PRIV_SSID, priv_ssid_len);
        strncpy(priv_pass, DEFAULT_PRIV_PASS, priv_pass_len);
        strncpy(pub_ssid, DEFAULT_PUB_SSID, pub_ssid_len);
        strncpy(pub_pass, DEFAULT_PUB_PASS, pub_pass_len);
        return ESP_OK;
    }

    size_t required_size = priv_ssid_len;
    if (nvs_get_str(my_handle, KEY_PRIV_SSID, priv_ssid, &required_size) != ESP_OK) {
        strncpy(priv_ssid, DEFAULT_PRIV_SSID, priv_ssid_len);
    }
    required_size = priv_pass_len;
    if (nvs_get_str(my_handle, KEY_PRIV_PASS, priv_pass, &required_size) != ESP_OK) {
        strncpy(priv_pass, DEFAULT_PRIV_PASS, priv_pass_len);
    }
    required_size = pub_ssid_len;
    if (nvs_get_str(my_handle, KEY_PUB_SSID, pub_ssid, &required_size) != ESP_OK) {
        strncpy(pub_ssid, DEFAULT_PUB_SSID, pub_ssid_len);
    }
    required_size = pub_pass_len;
    if (nvs_get_str(my_handle, KEY_PUB_PASS, pub_pass, &required_size) != ESP_OK) {
        strncpy(pub_pass, DEFAULT_PUB_PASS, pub_pass_len);
    }

    nvs_close(my_handle);
    ESP_LOGI(TAG, "Loaded Wi-Fi Config from NVS -> Private: %s, Public: %s", priv_ssid, pub_ssid);
    return ESP_OK;
}

// Hàm lưu thông tin Wi-Fi Private / Public vào NVS Flash
esp_err_t save_wifi_credentials(const char *priv_ssid, const char *priv_pass,
                                const char *pub_ssid, const char *pub_pass)
{
    nvs_handle_t my_handle;
    esp_err_t err = nvs_open(NVS_NAMESPACE, NVS_READWRITE, &my_handle);
    if (err != ESP_OK) return err;

    if (priv_ssid != NULL) {
        nvs_set_str(my_handle, KEY_PRIV_SSID, priv_ssid);
    }
    if (priv_pass != NULL) {
        nvs_set_str(my_handle, KEY_PRIV_PASS, priv_pass);
    }
    if (pub_ssid != NULL) {
        nvs_set_str(my_handle, KEY_PUB_SSID, pub_ssid);
    }
    if (pub_pass != NULL) {
        nvs_set_str(my_handle, KEY_PUB_PASS, pub_pass);
    }

    err = nvs_commit(my_handle);
    nvs_close(my_handle);
    ESP_LOGI(TAG, "Saved new Wi-Fi credentials to NVS Flash!");
    return err;
}

// Bắt đầu dịch vụ BLE Provisioning qua Bluetooth Smart (Giữ phát Bluetooth liên tục)
esp_err_t start_ble_provisioning(void)
{
    if (ble_prov_active) return ESP_OK;

    wifi_prov_mgr_config_t config = {
        .scheme = wifi_prov_scheme_ble,
        .scheme_event_handler = WIFI_PROV_EVENT_HANDLER_NONE
    };

    wifi_prov_mgr_init(config);
    wifi_prov_mgr_reset_provisioning();

    esp_event_handler_register(WIFI_PROV_EVENT, ESP_EVENT_ANY_ID, &get_prov_event_handler, NULL);

    // Dùng Security 1 (Xác thực an toàn với Proof of Possession: pharma123)
    const char *pop = "pharma123";
    wifi_prov_mgr_start_provisioning(WIFI_PROV_SECURITY_1, pop, PROV_BLE_DEV_NAME, NULL);
    wifi_prov_mgr_disable_auto_stop(1000);
    ble_prov_active = true;

    ESP_LOGI(TAG, "BLE Provisioning Service Started PERMANENTLY: %s (PoP: %s)", PROV_BLE_DEV_NAME, pop);
    return ESP_OK;
}

esp_err_t tutorial_connect(const char* wifi_ssid, const char* wifi_password)
{
    wifi_config_t wifi_config = { 0 };

    if (wifi_password != NULL && strlen(wifi_password) > 0) {
        wifi_config.sta.threshold.authmode = WIFI_AUTH_WPA2_PSK;
        strncpy((char*)wifi_config.sta.password, wifi_password, sizeof(wifi_config.sta.password));
    } else {
        wifi_config.sta.threshold.authmode = WIFI_AUTH_OPEN;
    }

    strncpy((char*)wifi_config.sta.ssid, wifi_ssid, sizeof(wifi_config.sta.ssid));

    wifi_retry_count = 0;
    xEventGroupClearBits(s_wifi_event_group, WIFI_CONNECTED_BIT | WIFI_FAIL_BIT);

    esp_wifi_stop();
    esp_wifi_set_ps(WIFI_PS_NONE);
    esp_wifi_set_storage(WIFI_STORAGE_RAM);
    esp_wifi_set_mode(WIFI_MODE_STA);
    esp_wifi_set_config(WIFI_IF_STA, &wifi_config);
    esp_wifi_start();

    EventBits_t bits = xEventGroupWaitBits(s_wifi_event_group, WIFI_CONNECTED_BIT | WIFI_FAIL_BIT,
        pdFALSE, pdFALSE, pdMS_TO_TICKS(10000));

    if (bits & WIFI_CONNECTED_BIT) {
        return ESP_OK;
    }

    return ESP_FAIL;
}

// Hàm cố gắng tái kết nối Wi-Fi (Private -> Public) khi thiết bị đang chạy ở chế độ 4G SIM Fallback
esp_err_t try_reconnect_wifi(void)
{
    char priv_ssid[32] = {0};
    char priv_pass[64] = {0};
    char pub_ssid[32]  = {0};
    char pub_pass[64]  = {0};

    load_wifi_credentials(priv_ssid, sizeof(priv_ssid), priv_pass, sizeof(priv_pass),
                          pub_ssid, sizeof(pub_ssid), pub_pass, sizeof(pub_pass));

    ESP_LOGI(TAG, "[Wi-Fi Reconnect] Attempting background Wi-Fi reconnect to Primary (%s)...", priv_ssid);
    if (tutorial_connect(priv_ssid, priv_pass) == ESP_OK) {
        ESP_LOGI(TAG, "SUCCESS! Reconnected to Primary Wi-Fi (%s).", priv_ssid);
        s_is_wifi_connected = true;
        return ESP_OK;
    }

    ESP_LOGW(TAG, "[Wi-Fi Reconnect] Primary Wi-Fi failed. Attempting Secondary (%s)...", pub_ssid);
    if (tutorial_connect(pub_ssid, pub_pass) == ESP_OK) {
        ESP_LOGI(TAG, "SUCCESS! Reconnected to Secondary Wi-Fi (%s).", pub_ssid);
        s_is_wifi_connected = true;
        return ESP_OK;
    }

    ESP_LOGW(TAG, "[Wi-Fi Reconnect] Reconnection failed. Staying on 4G SIM Fallback Mode.");
    esp_wifi_stop();
    s_is_wifi_connected = false;
    return ESP_FAIL;
}

// Kết nối Wi-Fi thông minh 2 cấp (Private -> Public -> Bật BLE nếu thất bại)
esp_err_t connect_wifi_smart(bool *is_wifi_online)
{
    tutorial_init();

    // 0. Mở Cửa sổ BLE Provisioning 30 giây đầu tiên ngay sau khi khởi động
    run_startup_ble_window(30);

    char priv_ssid[32] = {0};
    char priv_pass[64] = {0};
    char pub_ssid[32]  = {0};
    char pub_pass[64]  = {0};

    // 1. Đọc Wi-Fi từ NVS Flash
    load_wifi_credentials(priv_ssid, sizeof(priv_ssid), priv_pass, sizeof(priv_pass),
                          pub_ssid, sizeof(pub_ssid), pub_pass, sizeof(pub_pass));

    // 2. Thử kết nối Private Wi-Fi (Chính / Slot 1)
    ESP_LOGI(TAG, "Connecting to Primary Private Wi-Fi: %s...", priv_ssid);
    if (tutorial_connect(priv_ssid, priv_pass) == ESP_OK) {
        ESP_LOGI(TAG, "Connected to Primary Private Wi-Fi (%s)!", priv_ssid);
        *is_wifi_online = true;
        return ESP_OK;
    }

    // 3. Thử kết nối Public Wi-Fi (Phụ / Slot 2)
    ESP_LOGW(TAG, "Primary Wi-Fi failed. Trying Secondary Public Wi-Fi: %s...", pub_ssid);
    if (tutorial_connect(pub_ssid, pub_pass) == ESP_OK) {
        ESP_LOGI(TAG, "Connected to Secondary Public Wi-Fi (%s)!", pub_ssid);
        *is_wifi_online = true;
        return ESP_OK;
    }

    // 4. Nếu cả 2 Wi-Fi đều thất bại: Tắt Wi-Fi radio ngắt retry ngầm & bật 4G SIM Fallback
    esp_wifi_stop();
    ESP_LOGE(TAG, "Failed to connect to any Wi-Fi network!");
    ESP_LOGW(TAG, "1) Activated 4G SIM Fallback Mode.");
    ESP_LOGW(TAG, "2) Started BLE Provisioning Service (%s). Use Phone App to re-configure Wi-Fi.", PROV_BLE_DEV_NAME);
    *is_wifi_online = false;

    // Kích hoạt dịch vụ Bluetooth Provisioning trong nền để người dùng có thể đổi Wi-Fi bất kỳ lúc nào từ điện thoại
    start_ble_provisioning();

    return ESP_FAIL;
}
