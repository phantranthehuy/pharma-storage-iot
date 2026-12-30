 // The modem is still off and the UART pins have not been routed.
 ESP_ERROR_CHECK(uart_set_loop_back(port,true));
 uart_flush_input(port);
 constexpr char pattern[]="R12-UART1-012345";
 char echo[sizeof(pattern)]{};
 int sent=uart_write_bytes(port,pattern,sizeof(pattern)-1);
 int received=uart_read_bytes(port,echo,sizeof(pattern)-1,pdMS_TO_TICKS(300));
 ESP_ERROR_CHECK(uart_set_loop_back(port,false));
 uart_flush_input(port);
 printf("TEST LOOPBACK sent=%d read=%d match=%d\n",sent,received,
     received==sizeof(pattern)-1&&!memcmp(echo,pattern,sizeof(pattern)-1));
