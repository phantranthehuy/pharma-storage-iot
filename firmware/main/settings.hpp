#pragma once
// Set only in local.hpp. Never distribute configured firmware.
#if __has_include("local.hpp")
#include "local.hpp"
#else
#include "example.hpp"
#endif

#ifndef R12_REAL_PUMP_TEST
#define R12_REAL_PUMP_TEST 0
#endif
#if R12_REAL_PUMP_TEST && FIELD_MODE
#error Real pump bench firmware cannot enable automatic operation
#endif

#ifndef R12_NET_CHECK
#define R12_NET_CHECK 0
#endif
#if R12_NET_CHECK && (R12_REAL_PUMP_TEST || FIELD_MODE || SMS_ENABLED || CALL_ENABLED)
#error Network diagnostic requires outputs and automatic notifications disabled
#endif
