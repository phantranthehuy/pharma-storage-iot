#ifndef OUTPUT_H
#define OUTPUT_H

#include <stdint.h>
#include "esp_err.h"
#include "hal/gpio_types.h"
#include "driver/ledc.h"

#define PUMP_PWM_GPIO       GPIO_NUM_26
#define PUMP_PWM_MODE       LEDC_LOW_SPEED_MODE
#define PUMP_PWM_TIMER      LEDC_TIMER_0
#define PUMP_PWM_CHANNEL    LEDC_CHANNEL_0
#define PUMP_PWM_DUTY_RES   LEDC_TIMER_8_BIT // 8-bit resolution (0 - 255)
#define PUMP_PWM_FREQ       5000              // 5 kHz frequency

void init(gpio_num_t gpio_num);
void set_level(gpio_num_t gpio_num, int level);

// PWM functions for Pump on IO26
void pump_pwm_init(void);
void pump_pwm_set_duty(uint32_t duty);
void pump_pwm_set_percent(uint8_t percent);
uint32_t pump_pwm_get_duty(void);

#endif