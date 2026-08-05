const net = require('net');

const HOST = '127.0.0.1';
const PORT = 9000;

// Tạo TCP client
const client = new net.Socket();

// Kết nối đến server
client.connect(PORT, HOST, () => {
    console.log(`\x1b[35m[Test Client] Đã kết nối tới TCP server tại ${HOST}:${PORT}\x1b[0m`);

    // Gửi dữ liệu mỗi 2 giây
    setInterval(() => {
        const data = genFakeSensorData();
        client.write(data + '\n');
        console.log('\x1b[90m[TX → Server]\x1b[0m', data);
    }, 2000);
});

// Xử lý dữ liệu phản hồi (nếu có)
client.on('data', (data) => {
    console.log('\x1b[36m[RX ← Server]\x1b[0m', data.toString());
});

client.on('close', () => console.log('\x1b[31m[Test Client] Mất kết nối với server\x1b[0m'));
client.on('error', (err) => console.error('[TCP Error]', err.message));

// =============== Hàm tạo dữ liệu ngẫu nhiên ===============
function genFakeSensorData() {
    // Tạo timestamp giả lập: [YYYY-MM-DD HH:mm:ss]
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const timeStr = now.toTimeString().slice(0, 8);
    const timestamp = `[${dateStr} ${timeStr}]`;

    // HS3001: Temperature & Humidity
    const temp = (25 + Math.random() * 5).toFixed(2); // 25-30 °C
    const hum = (50 + Math.random() * 20).toFixed(2); // 50-70 %

    // ZMOD4410: TVOC, eCO2, IAQ
    const tvoc = Math.floor(50 + Math.random() * 450); // 50-500 ppb
    const eco2 = Math.floor(400 + Math.random() * 600); // 400-1000 ppm
    const iaq = Math.floor(Math.random() * 100); // 0-100 index

    // Chọn ngẫu nhiên gửi gói tin HS3001 hoặc ZMOD4410 để mô phỏng thực tế
    // Vì trong thực tế các cảm biến có thể gửi riêng lẻ
    if (Math.random() > 0.5) {
        // Gói tin HS3001: [2025-12-08 10:00:00] dev=ck-ra6m5-01 sensor=hs3001 temp=27.50C
        // Lưu ý: Gửi 2 dòng riêng biệt cho temp và hum như log thực tế
        return `${timestamp} dev=ck-ra6m5-01 sensor=hs3001 temp=${temp}C\n${timestamp} dev=ck-ra6m5-01 sensor=hs3001 hum=${hum}%`;
    } else {
        // Gói tin ZMOD4410: [2025-12-08 10:00:00] dev=ck-ra6m5-01 sensor=zmod4410 tvoc=${tvoc}ppb\n${timestamp} dev=ck-ra6m5-01 sensor=zmod4410 eco2=${eco2}ppm\n${timestamp} dev=ck-ra6m5-01 sensor=zmod4410 iaq=${iaq}`;
    }
}
