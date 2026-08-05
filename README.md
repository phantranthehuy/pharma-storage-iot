# Environmental Monitoring System — EE4011 | HCMUT

An end-to-end IoT Environmental Monitoring System developed for **Course Project EE4011** at Ho Chi Minh City University of Technology (HCMUT). 

The system collects outdoor and indoor environmental metrics (Ozone, NO₂, TVOC, AQI, IAQ) using an ESP32 microcontroller and streams real-time data to a Node.js Express backend via TCP and MQTT, rendered on a web dashboard with Socket.IO.

---

## 🏗️ System Architecture

```
┌─────────────────────────┐          TCP / MQTT          ┌─────────────────────────┐          Socket.IO         ┌─────────────────────────┐
│       ESP32 Board       │ ───────────────────────────> │  Node.js Express Server │ ─────────────────────────> │   Web Dashboard (UI)    │
│  (ZMOD4410 & ZMOD4510)  │   Port 9000 / Port 1883     │  (SQLite DB / Services) │       Port 3000          │  (Chart.js / Realtime)  │
└─────────────────────────┘                              └─────────────────────────┘                                └─────────────────────────┘
```

---

## 📁 Repository Directory Structure

```text
Code/
├── Code_ESP32/               # ESP32 Firmware (ESP-IDF C/C++)
│   ├── CMakeLists.txt        # Build system configuration
│   ├── main/                 # Main ESP32 source code
│   ├── components/           # Sensor driver components (ZMOD4410 / ZMOD4510)
│   └── sdkconfig             # ESP-IDF SDK configuration
│
├── Code_Website/             # Backend Server & Web Frontend
│   ├── config/               # Database connection (SQLite)
│   ├── controllers/          # Request handlers & business logic
│   ├── data/                 # SQLite database storage (data.db)
│   ├── models/               # Data schema definitions
│   ├── public/               # Static web frontend (HTML/CSS/JS)
│   ├── routes/               # Express API endpoints (/api/...)
│   ├── scripts/              # Helper scripts (reset-db.js, model servers)
│   ├── services/             # TCP, MQTT, and Socket.IO server services
│   └── server.js             # Main server entry point
│
├── .gitignore                # Global git ignore configuration
└── README.md                 # Project documentation
```

---

## 🚀 Quick Start Guide

### 1. Web Server Setup (`Code_Website`)

1. Navigate to the web application directory:
   ```bash
   cd Code_Website
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the server:
   ```bash
   node server.js
   ```

4. Open your browser and visit:
   - Web Dashboard: [http://localhost:3000](http://localhost:3000)
   - API Status: `http://localhost:3000/api/`

---

### 2. ESP32 Firmware Setup (`Code_ESP32`)

1. Navigate to the ESP32 project directory:
   ```bash
   cd Code_ESP32
   ```

2. Set up the ESP-IDF environment:
   ```bash
   get_idf
   ```

3. Build and flash the target ESP32 device:
   ```bash
   idf.py build
   idf.py -p /dev/tty.usbserial-XXXX flash monitor
   ```

---

## 🛠️ Tech Stack & Protocols

- **Firmware**: ESP-IDF (C/C++), FreeRTOS
- **Sensors**: Renesas ZMOD4410 (Indoor IAQ/TVOC) & ZMOD4510 (Outdoor AQI/O₃/NO₂)
- **Backend**: Node.js, Express.js, SQLite3
- **Communication Protocols**: TCP Sockets, MQTT (Aedes Broker), Socket.IO
- **Frontend**: HTML5, CSS3, JavaScript, Chart.js

---

## 📜 License
Developed for EE4011 Coursework — Ho Chi Minh City University of Technology (HCMUT).
