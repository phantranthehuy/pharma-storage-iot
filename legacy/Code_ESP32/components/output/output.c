#include <stdio.h>
#include <inttypes.h>
#include <driver/gpio.h>
#include "driver/ledc.h"
#include "esp_log.h"
#include "output.h"

static const char *TAG_OUTPUT = "OUTPUT_PWM";
static uint32_t s_current_duty = 0;

void init(gpio_num_t gpio_num){
    gpio_config_t io_conf = {};
    //disable interrupt
    io_conf.intr_type = GPIO_INTR_DISABLE;
    //set as output mode
    io_conf.mode = GPIO_MODE_OUTPUT;
    //bit mask of the pins that you want to set,e.g.GPIO18/19
    io_conf.pin_bit_mask = (1ULL << gpio_num);
    //disable pull-down mode
    io_conf.pull_down_en = 0;
    //disable pull-up mode
    io_conf.pull_up_en = 0;
    //configure GPIO with the given settings
    gpio_config(&io_conf);
}

void set_level(gpio_num_t gpio_num,int level){
    gpio_set_level(gpio_num, level);
}

// Khởi tạo PWM cho máy bơm trên chân IO26, mặc định ở mức thấp nhất (duty = 0)
void pump_pwm_init(void) {
    ledc_timer_config_t ledc_timer = {
        .speed_mode       = PUMP_PWM_MODE,
        .timer_num        = PUMP_PWM_TIMER,
        .duty_resolution  = PUMP_PWM_DUTY_RES,
        .freq_hz          = PUMP_PWM_FREQ,
        .clk_cfg          = LEDC_AUTO_CLK
    };
    esp_err_t err = ledc_timer_config(&ledc_timer);
    if (err != ESP_OK) {
        ESP_LOGE(TAG_OUTPUT, "Failed to config LEDC timer: %s", esp_err_to_name(err));
        return;
    }

    ledc_channel_config_t ledc_channel = {
        .speed_mode     = PUMP_PWM_MODE,
        .channel        = PUMP_PWM_CHANNEL,
        .timer_sel      = PUMP_PWM_TIMER,
        .intr_type      = LEDC_INTR_DISABLE,
        .gpio_num       = PUMP_PWM_GPIO,
        .duty           = 0, // Mặc định ở mức thấp nhất (0)
        .hpoint         = 0
    };
    err = ledc_channel_config(&ledc_channel);
    if (err != ESP_OK) {
        ESP_LOGE(TAG_OUTPUT, "Failed to config LEDC channel: %s", esp_err_to_name(err));
        return;
    }

    s_current_duty = 0;
    ESP_LOGI(TAG_OUTPUT, "Pump PWM initialized on GPIO %d (Default duty: 0 / lowest level)", PUMP_PWM_GPIO);
}

// Cài đặt mức PWM trực tiếp (0 - 255)
void pump_pwm_set_duty(uint32_t duty) {
    if (duty > 255) {
        duty = 255;
    }
    s_current_duty = duty;
    ledc_set_duty(PUMP_PWM_MODE, PUMP_PWM_CHANNEL, duty);
    ledc_update_duty(PUMP_PWM_MODE, PUMP_PWM_CHANNEL);
    ESP_LOGI(TAG_OUTPUT, "Pump PWM duty set to: %" PRIu32 " / 255 (%.1f%%)", duty, (duty * 100.0f) / 255.0f);
}

// Cài đặt mức PWM theo phần trăm (0 - 100%)
void pump_pwm_set_percent(uint8_t percent) {
    if (percent > 100) percent = 100;
    uint32_t duty = (percent * 255) / 100;
    pump_pwm_set_duty(duty);
}

// Lấy giá trị PWM hiện tại
uint32_t pump_pwm_get_duty(void) {
    return s_current_duty;
}



