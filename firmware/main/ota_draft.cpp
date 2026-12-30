// R12 OTA prototype. Excluded from the default build.
// Requires a PPP IP address, a valid system clock, and a trusted HTTPS server.
// This prototype requires OTA application slots and an OTA data partition.
// On success, select the new slot for the next boot without rebooting automatically.
// This prototype lacks signature verification, version checks, and rollback handling.

#include <cstring>
#include "esp_crt_bundle.h"
#include "esp_err.h"
#include "esp_http_client.h"
#include "esp_https_ota.h"
#include "esp_log.h"
#include "esp_ota_ops.h"

esp_err_t r12_ota_draft(const char *url) {
    if (url == nullptr || std::strncmp(url, "https://", 8) != 0)
        return ESP_ERR_INVALID_ARG;
    if (esp_ota_get_next_update_partition(nullptr) == nullptr) return ESP_ERR_NOT_FOUND;
    esp_http_client_config_t http = {};
    http.url = url;
    http.crt_bundle_attach = esp_crt_bundle_attach;
    http.timeout_ms = 30000;
    http.disable_auto_redirect = true;
    esp_https_ota_config_t ota = {};
    ota.http_config = &http;
    const esp_err_t err = esp_https_ota(&ota);
    if (err != ESP_OK) ESP_LOGE("r12_ota", "OTA failed: %s", esp_err_to_name(err));
    else ESP_LOGI("r12_ota", "Image selected for next boot; restart only when safe");
    return err;
}