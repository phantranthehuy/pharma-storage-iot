// ====== Import thư viện ======
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const net = require('net');
const cors = require('cors');

// ====== Khởi tạo server ======
const app = express();
const server = http.createServer(app);
const io = socketIO(server, { cors: { origin: "*" } });

// ====== Cấu hình ======
app.use(cors());
app.use(express.static('public')); // Phục vụ file HTML/CSS/JS trong thư mục public/

const TCP_PORT = 5000;   // RA6M5 gửi TCP đến
const WEB_PORT = 3000;   // Trình duyệt truy cập web tại http://localhost:3000

// ====== Tạo TCP server để nhận dữ liệu từ kit RA6M5 ======
const tcpServer = net.createServer((socket) => {
    console.log("RA6M5 connected");

    socket.on('data', (data) => {
        const raw = data.toString().trim();
        console.log("Received from RA6M5:", raw);

        // Giả định format dữ liệu: "ZMOD4510:O3=0.02,NO2=0.01,AQI=35;ZMOD4410:TVOC=120,IAQ=80"
        const parsed = parseSensorData(raw);
        io.emit('sensorData', parsed);  // Gửi cho web client
    });

    socket.on('close', () => {
        console.log("RA6M5 disconnected");
    });
});

// ====== Hàm phân tích dữ liệu TCP từ RA6M5 ======
function parseSensorData(str) {
    const result = {
        ZMOD4510: { O3: 0, NO2: 0, AQI: 0 },
        ZMOD4410: { TVOC: 0, IAQ: 0 }
    };

    try {
        const parts = str.split(';');
        parts.forEach(p => {
            if (p.includes('ZMOD4510')) {
                const m = p.match(/O3=([\d.]+).*NO2=([\d.]+).*AQI=(\d+)/);
                if (m) {
                    result.ZMOD4510 = { O3: +m[1], NO2: +m[2], AQI: +m[3] };
                }
            }
            if (p.includes('ZMOD4410')) {
                const m = p.match(/TVOC=(\d+).*IAQ=(\d+)/);
                if (m) {
                    result.ZMOD4410 = { TVOC: +m[1], IAQ: +m[2] };
                }
            }
        });
    } catch (err) {
        console.error("Parse error:", err);
    }

    return result;
}

// ====== Khởi động TCP server ======
tcpServer.listen(TCP_PORT, () => {
    console.log(`TCP server listening on port ${TCP_PORT}`);
});

// ====== WebSocket server cho client web ======
io.on('connection', (socket) => {
    console.log('Web client connected');
});

// ====== Chạy web server ======
server.listen(WEB_PORT, () => {
    console.log(`Web server running at http://localhost:${WEB_PORT}`);
});


