/*
 * smtp_client.c - Gửi email SMTP có SSL cho ESP-IDF
 */

 #include <string.h>
 #include <stdio.h>
 #include <sys/socket.h>  // setsockopt, SOL_SOCKET
 #include <netinet/in.h>  // SO_RCVTIMEO
 #include <sys/time.h>    // struct timeval
 #include "esp_log.h"
 #include "esp_err.h"
 
 #include "mbedtls/base64.h"
 #include "mbedtls/ssl.h"
 #include "mbedtls/net_sockets.h"
 #include "mbedtls/debug.h"
 #include "mbedtls/ctr_drbg.h"
 #include "mbedtls/entropy.h"
 
 #include "smtp_client.h"
 
 #define SMTP_TIMEOUT_MS 5000
 
 static const char *TAG = "smtp_client";
 
 typedef struct {
     smtp_client_config_t config;
     mbedtls_net_context server_fd;
     mbedtls_ssl_context ssl;
     mbedtls_ssl_config conf;
     mbedtls_entropy_context entropy;
     mbedtls_ctr_drbg_context ctr_drbg;
 } smtp_client_internal_t;
 
 static smtp_client_internal_t client;
 
 static esp_err_t smtp_base64_encode(const char *input, char *output, size_t output_size) {
     size_t out_len = 0;
     int ret = mbedtls_base64_encode((unsigned char *)output, output_size, &out_len,
                                      (const unsigned char *)input, strlen(input));
     if (ret == 0) {
         output[out_len] = '\0';
         return ESP_OK;
     }
     return ESP_FAIL;
 }
 
 static esp_err_t smtp_send(const char *data) {
     ESP_LOGD(TAG, "SMTP SEND: %s", data);
     int ret = mbedtls_ssl_write(&client.ssl, (const unsigned char *)data, strlen(data));
     return (ret >= 0) ? ESP_OK : ESP_FAIL;
 }
 
 static esp_err_t smtp_recv(char *buf, size_t buf_size) {
     int ret = mbedtls_ssl_read(&client.ssl, (unsigned char *)buf, buf_size - 1);
     if (ret >= 0) {
         buf[ret] = '\0';
         ESP_LOGD(TAG, "SMTP RECV: %s", buf);
         return ESP_OK;
     }
     return ESP_FAIL;
 }
 
 static bool smtp_check_response(const char *buf, const char *expected_code) {
     return strncmp(buf, expected_code, strlen(expected_code)) == 0;
 }
 
 static esp_err_t smtp_connect() {
     char buf[512];
     char *pers = "smtp_client";
 
     mbedtls_net_init(&client.server_fd);
     mbedtls_ssl_init(&client.ssl);
     mbedtls_ssl_config_init(&client.conf);
     mbedtls_ctr_drbg_init(&client.ctr_drbg);
     mbedtls_entropy_init(&client.entropy);
 
     if (mbedtls_ctr_drbg_seed(&client.ctr_drbg, mbedtls_entropy_func, &client.entropy,
                                (const unsigned char *)pers, strlen(pers)) != 0) {
         ESP_LOGE(TAG, "RNG seed failed");
         return ESP_FAIL;
     }
 
     char port_str[6];
     snprintf(port_str, sizeof(port_str), "%d", client.config.port);
     if (mbedtls_net_connect(&client.server_fd, client.config.server, port_str, MBEDTLS_NET_PROTO_TCP) != 0) {
         ESP_LOGE(TAG, "Connect to server failed");
         return ESP_FAIL;
     }
 
     struct timeval timeout = {
         .tv_sec = SMTP_TIMEOUT_MS / 1000,
         .tv_usec = (SMTP_TIMEOUT_MS % 1000) * 1000
     };
     setsockopt(client.server_fd.fd, SOL_SOCKET, SO_RCVTIMEO, &timeout, sizeof(timeout));
 
     if (mbedtls_ssl_config_defaults(&client.conf,
                                     MBEDTLS_SSL_IS_CLIENT,
                                     MBEDTLS_SSL_TRANSPORT_STREAM,
                                     MBEDTLS_SSL_PRESET_DEFAULT) != 0) {
         ESP_LOGE(TAG, "SSL config failed");
         return ESP_FAIL;
     }
 
     mbedtls_ssl_conf_authmode(&client.conf, client.config.skip_cert_verify ? MBEDTLS_SSL_VERIFY_NONE : MBEDTLS_SSL_VERIFY_REQUIRED);
     mbedtls_ssl_conf_rng(&client.conf, mbedtls_ctr_drbg_random, &client.ctr_drbg);
 
     if (mbedtls_ssl_setup(&client.ssl, &client.conf) != 0) {
         ESP_LOGE(TAG, "SSL setup failed");
         return ESP_FAIL;
     }
 
     mbedtls_ssl_set_bio(&client.ssl, &client.server_fd, mbedtls_net_send, mbedtls_net_recv, NULL);
 
     if (mbedtls_ssl_handshake(&client.ssl) != 0) {
         ESP_LOGE(TAG, "SSL handshake failed");
         return ESP_FAIL;
     }
 
     if (smtp_recv(buf, sizeof(buf)) != ESP_OK || !smtp_check_response(buf, "220")) {
         ESP_LOGE(TAG, "SMTP server not ready");
         return ESP_FAIL;
     }
 
     return ESP_OK;
 }
 
 static esp_err_t smtp_authenticate() {
    char buf[512], encoded[256];

    smtp_send("EHLO esp32\r\n");
    smtp_recv(buf, sizeof(buf));
    ESP_LOGI(TAG, "EHLO resp: %s", buf);

    // Dùng AUTH PLAIN (Gửi cả Username & Password trong 1 bước duy nhất chống trễ mạng)
    char plain_buf[256];
    int user_len = strlen(client.config.username);
    int pass_len = strlen(client.config.password);
    
    plain_buf[0] = '\0';
    memcpy(plain_buf + 1, client.config.username, user_len);
    plain_buf[1 + user_len] = '\0';
    memcpy(plain_buf + 1 + user_len + 1, client.config.password, pass_len);
    int plain_len = 1 + user_len + 1 + pass_len;

    size_t out_len = 0;
    mbedtls_base64_encode((unsigned char *)encoded, sizeof(encoded), &out_len,
                           (const unsigned char *)plain_buf, plain_len);
    encoded[out_len] = '\0';

    char auth_cmd[512];
    snprintf(auth_cmd, sizeof(auth_cmd), "AUTH PLAIN %s\r\n", encoded);
    smtp_send(auth_cmd);
    smtp_recv(buf, sizeof(buf));
    ESP_LOGI(TAG, "AUTH PLAIN resp: %s", buf);

    return smtp_check_response(buf, "235") ? ESP_OK : ESP_FAIL;
}

esp_err_t smtp_client_init(const smtp_client_config_t *config) {
     memset(&client, 0, sizeof(client));
     client.config = *config;
     return smtp_connect();
 }
 
 esp_err_t smtp_client_send_email(const smtp_email_t *email) {
     char buf[1024];
 
     if (smtp_authenticate() != ESP_OK) return ESP_FAIL;
 
     snprintf(buf, sizeof(buf), "MAIL FROM:<%s>\r\n", email->from);
     smtp_send(buf);
     smtp_recv(buf, sizeof(buf));
 
     snprintf(buf, sizeof(buf), "RCPT TO:<%s>\r\n", email->to);
     smtp_send(buf);
     smtp_recv(buf, sizeof(buf));
 
     smtp_send("DATA\r\n");
     smtp_recv(buf, sizeof(buf));
 
    snprintf(buf, sizeof(buf),
             "From: %s <%s>\r\nTo: <%s>\r\nSubject: %s\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n%s\r\n.\r\n",
             (email->from_name && strlen(email->from_name) > 0) ? email->from_name : email->from,
             email->from ? email->from : "",
             email->to ? email->to : "",
             email->subject ? email->subject : "",
             email->message ? email->message : "");
 
     smtp_send(buf);
     smtp_recv(buf, sizeof(buf));
 
     if (!smtp_check_response(buf, "250")) {
         ESP_LOGE(TAG, "Failed to send email content");
         return ESP_FAIL;
     }
 
     ESP_LOGI(TAG, "Email sent successfully.");
     return ESP_OK;
 }
 
 esp_err_t smtp_client_deinit(void) {
     smtp_send("QUIT\r\n");
     mbedtls_ssl_close_notify(&client.ssl);
     mbedtls_net_free(&client.server_fd);
     mbedtls_ssl_free(&client.ssl);
     mbedtls_ssl_config_free(&client.conf);
     mbedtls_ctr_drbg_free(&client.ctr_drbg);
     mbedtls_entropy_free(&client.entropy);
     return ESP_OK;
 }