#pragma once
#include <atomic>
extern std::atomic<unsigned> smsNumber;
extern std::atomic<unsigned> csqTime;
extern std::atomic<bool> signalCheck;
extern std::atomic<bool> wifiUp,pppUp,modemOn;
extern std::atomic<int> alertDetail;
extern std::atomic<int> radioState,signalRSSI,sendState,callState,alertPending;
void modemTask(void*);
