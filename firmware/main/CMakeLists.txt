if(R12_VOICE_ONLY)
 idf_component_register(SRCS "voice_probe.cpp" INCLUDE_DIRS ".")
 return()
endif()
idf_component_register(SRCS "main.cpp" "modem.cpp" INCLUDE_DIRS "." EMBED_TXTFILES "index.html")

if(R12_REAL_PUMP_TEST)
  target_compile_definitions(${COMPONENT_LIB} PRIVATE R12_REAL_PUMP_TEST=1)
endif()
if(R12_OTA_DRAFT)
  target_sources(${COMPONENT_LIB} PRIVATE "ota_draft.cpp")
  endif()
  