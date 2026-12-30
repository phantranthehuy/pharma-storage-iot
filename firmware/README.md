# R12 firmware

ESP32-S3 application for sensing, pump control, local alerts, and telemetry over Wi-Fi or LTE PPP.

## Build

Use ESP-IDF 5.5.2 with the ESP32-S3 toolchain. From this directory, run `python3 configure.py` to create a private device configuration. The build uses a signing key at `.private/ota.pem`. Run `bash build.sh` after setting up the build profile and key.

Use the existing device signing key for updates to an installed board. See the [original OTA notes](OTA.md) for the release procedure and board-specific constraints.

## Source layout

- [main/core.hpp](main/core.hpp) contains control and forecasting logic.
- [main/main.cpp](main/main.cpp) connects sensing, the pump output, and telemetry.
- [main/modem.cpp](main/modem.cpp) handles the modem and SMS.
- [web/](web/) contains the dashboard source. Run `python3 web/build.py` to regenerate the embedded page.
- [tests/](tests/) contains host-side tests.

[Deployment guide](deployment/README.md) · [Original Vietnamese firmware notes](README.vi.md)
