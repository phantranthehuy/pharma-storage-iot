#ifndef UART_H
#define UART_H

typedef void (*func_ptr)(char *);
void module_sim(func_ptr func);
void call_back_uart(void* f);
void make_call(const char *phone_number);
void send_sms(const char *phone_number, const char *message);
bool is_sim_inserted(void);
bool send_mqtt_4g(const char *broker_ip, int port, const char *client_id, const char *topic, const char *payload);

#endif