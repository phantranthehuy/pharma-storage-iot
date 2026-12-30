const net = require('net');
const ReadingModel = require('../models/readingModel');

const SENSOR_UNIT_MAP = {
    O3: 'ppm',
    NO2: 'ppm',
    AQI: 'index',
    TVOC: 'ppb',
    IAQ: 'index',
    TEMP: '°C',
    HUM: '%',
    ECO2: 'ppm'
};

// Map từ khóa trong log C (chữ thường) sang mã chuẩn Server (chữ hoa)
const METRIC_MAPPING = {
    'temp': 'TEMP',
    'hum': 'HUM',
    'tvoc': 'TVOC',
    'eco2': 'ECO2',
    'iaq': 'IAQ',
    'o3': 'O3',
    'no2': 'NO2'
};

function parseTcpPayload(payload) {
    if (!payload) return [];
    const sanitized = payload.trim();
    if (!sanitized) return [];

    // Sử dụng thời gian hiện tại của Server làm chuẩn
    const timestamp = new Date().toISOString();
    const readings = [];

    // Tách chuỗi bằng khoảng trắng để xử lý định dạng từ file C
    // Ví dụ: [2025-12-07 20:21:06] dev=ck-ra6m5-01 sensor=hs3001 temp=30.87C
    const parts = sanitized.split(/\s+/);
    
    let device = 'UNKNOWN';
    
    // 1. Tìm Device ID
    const devPart = parts.find(p => p.startsWith('dev='));
    if (devPart) {
        device = devPart.split('=')[1];
    } else if (sanitized.includes(':') && !sanitized.includes('dev=')) {
        // Fallback cho định dạng cũ (nếu có): Device:Metric=Value
        device = sanitized.split(':')[0];
    }

    // 2. Tìm dữ liệu cảm biến
    parts.forEach(part => {
        // Bỏ qua các phần không chứa dữ liệu hoặc là metadata
        if (!part.includes('=')) return; // Bỏ qua timestamp [Date Time]
        if (part.startsWith('dev=') || part.startsWith('sensor=')) return;

        const [rawKey, rawValueStr] = part.split('=');
        if (!rawKey || !rawValueStr) return;

        // Chuyển key sang chữ hoa (temp -> TEMP)
        const metricKey = METRIC_MAPPING[rawKey.toLowerCase()] || rawKey.toUpperCase();
        
        // Tách số từ chuỗi (ví dụ: "30.87C" -> 30.87)
        const numericValue = parseFloat(rawValueStr);
        
        if (!isNaN(numericValue)) {
            const unit = SENSOR_UNIT_MAP[metricKey] || null;
            
            readings.push({
                device,
                metric: metricKey,
                value: numericValue,
                unit,
                timestamp,
                source: 'tcp' // Đánh dấu nguồn dữ liệu
            });
        }
    });

    return readings;
}

function startTcpServer(port, io) {
    const server = net.createServer((socket) => {
        console.log("\x1b[36mCV2 (RA6M5) connected\x1b[0m");
        
        socket.on('data', (data) => {
            const payload = data.toString();
            console.log("\x1b[36mReceived from CV2:\x1b[0m", payload.trim());
            
            // Gửi phản hồi ACK để RA6M5 biết server đã nhận được
            // Nếu không có ACK, RA6M5 có thể bị treo do chờ đợi
            socket.write('ACK\r\n');
            
            const lines = payload.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            
            lines.forEach(line => {
                const readings = parseTcpPayload(line);
                if (!readings.length) return;

                console.log('\x1b[36mParsed sensor readings:\x1b[0m', readings);
                
                // Save to DB and emit - Process sequentially to avoid race conditions
                (async () => {
                    const savedReadings = [];
                    for (const r of readings) {
                        try {
                            const saved = await ReadingModel.saveFromRaw(r);
                            savedReadings.push(saved);
                        } catch (err) {
                            // Ignore unique constraint errors (duplicates)
                            if (err.code !== 'SQLITE_CONSTRAINT') {
                                console.error('Error saving TCP data:', err);
                            }
                        }
                    }
                    if (savedReadings.length > 0) {
                        io.emit('sensorData', savedReadings);
                    }
                })();
            });
        });

        socket.on('end', () => {
            console.log("\x1b[31mCV2 disconnected\x1b[0m");
        });

        socket.on('error', (err) => {
            console.error("TCP error:", err);
        });
    });

    server.listen(port, () => {
        console.log(`\x1b[36mTCP Server listening on port ${port} (for CV2)\x1b[0m`);
    });

    server.on('error', (e) => {
        if (e.code === 'EADDRINUSE') {
            console.error(`\x1b[31mError: TCP Port ${port} is already in use. Please stop other processes using this port.\x1b[0m`);
        } else {
            console.error('\x1b[31mTCP Server error:\x1b[0m', e);
        }
    });

    return server;
}

module.exports = startTcpServer;
