# Pharmaceutical Storage IoT

Graduation project for real-time environmental monitoring and automated flood warning and mitigation in small pharmaceutical warehouses.

An ESP32-S3 reads temperature and humidity from an SHT30 sensor and water levels from three float switches. The controller operates a PWM-driven pump and reports telemetry over Wi-Fi or LTE. The dashboard provides live readings, alert history, and device configuration.

## Repository layout

| Directory | Purpose |
| --- | --- |
| [firmware/main](firmware/main) | Embedded control, modem integration, and OTA updates. |
| [firmware/web](firmware/web) | Dashboard source shared by the board and server. |
| [firmware/server](firmware/server) | Node.js backend, SQLite, notifications, and hydrological data. |
| [firmware/deployment](firmware/deployment) | AWS Lightsail deployment scripts and service configuration. |
| [hardware/pcb](hardware/pcb) | KiCad project, component libraries, BOM, and manufacturing outputs. |
| [hardware/enclosure](hardware/enclosure) | Printable enclosure models. |
| [docs](docs) | Graduation report, defense slides, and supporting documentation. |
| [legacy](legacy) | Earlier project implementation. |

## Work with the project

- **Dashboard demo.** From `firmware/`, run `python3 web/build.py`, then open `main/index.html` in a browser.
- **Firmware.** Use ESP-IDF 5.5.2. Run `python3 configure.py` from `firmware/` to set up a local profile. The signed build requires the private signing key at `.private/ota.pem`. Run `bash build.sh` after configuring it.
- **PCB.** Open the [KiCad project](hardware/pcb/KiCad/pharma-storage-iot-lite.kicad_pro) alongside its local component libraries.
- **Documents.** Build the report or slides with `latexmk -xelatex -interaction=nonstopmode -halt-on-error main.tex` from the corresponding directory.

[Graduation report (Vietnamese)](docs/report/main.pdf) · [Defense slides (Vietnamese)](docs/slides/main.pdf) · [Original Vietnamese documentation](README.vi.md)
