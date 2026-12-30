const aedes = require('aedes')();
const net = require('net');
const ReadingModel = require('../models/readingModel');
const DeviceModel = require('../models/deviceModel');

const MQTT_PORT = 1883;

// Map MQTT keys from ESP32 to Database Sensor Types & Units
const METRIC_MAPPING = {
    'tem': { type: 'TEMP', unit: '°C' },
    'temperature': { type: 'TEMP', unit: '°C' },
    'hum': { type: 'HUM', unit: '%' },
    'humidity': { type: 'HUM', unit: '%' },
    'water': { type: 'WATER', unit: 'level' },
    'waterLevel': { type: 'WATER', unit: 'level' },
    'o3': { type: 'O3', unit: 'ppm' },
    'O3': { type: 'O3', unit: 'ppm' },
    'no2': { type: 'NO2', unit: 'ppm' },
    'NO2': { type: 'NO2', unit: 'ppm' },
    'aqi': { type: 'AQI', unit: 'index' },
    'AQI': { type: 'AQI', unit: 'index' },
    'tvoc': { type: 'TVOC', unit: 'ppb' },
    'TVOC': { type: 'TVOC', unit: 'ppb' },
    'iaq': { type: 'IAQ', unit: 'index' },
    'IAQ': { type: 'IAQ', unit: 'index' }
};

let aedesInstance = null;

function startMqttServer(io) {
    aedesInstance = aedes;
    const server = net.createServer(aedes.handle);

    server.listen(MQTT_PORT, '0.0.0.0', function () {
        console.log(`\x1b[36mMQTT Broker running on port ${MQTT_PORT} (0.0.0.0)\x1b[0m`);
    });

    // Accept all clients (store deviceId from username or client id)
    aedes.authenticate = function (client, username, password, callback) {
        client.deviceId = username || client.id || 'ESP32_DEVICE_01';
        callback(null, true);
    };

    // Client connected
    aedes.on('client', function (client) {
        if (!client || !client.deviceId) return;
        const ip = client.conn && client.conn.remoteAddress ? client.conn.remoteAddress.replace(/^.*:/, '') : null;
        console.log(`\x1b[32mMQTT Client Connected: ${client.deviceId} (${ip || 'N/A'})\x1b[0m`);
        DeviceModel.touchActivity(client.deviceId, ip, () => {
            if (io) io.emit('deviceUpdated');
        });
    });

    // Client disconnected
    aedes.on('clientDisconnect', function (client) {
        if (!client || !client.deviceId) return;
        console.log(`\x1b[31mMQTT Client Disconnected: ${client.deviceId}\x1b[0m`);
        DeviceModel.setStatusByName(client.deviceId, 'offline', () => {
            if (io) io.emit('deviceUpdated');
        });
    });

    // Handle incoming MQTT publications
    aedes.on('publish', async function (packet, client) {
        if (!client) return; // Ignore internal system messages

        const topic = packet.topic;
        const payload = packet.payload.toString();

        if (topic === 'v1/devices/me/telemetry') {
            console.log(`\x1b[36mMQTT Received from ${client.deviceId}:\x1b[0m`, payload);

            try {
                const data = JSON.parse(payload);
                const device = client.deviceId;
                const ipAddress = client.conn && client.conn.remoteAddress ? client.conn.remoteAddress.replace(/^.*:/, '') : null;
                const savedReadings = [];

                for (const [key, rawValue] of Object.entries(data)) {
                    if (['cmd_ack', 'cmd_status', 'pump_status'].includes(key)) continue;
                    const mapped = METRIC_MAPPING[key] || { type: key.toUpperCase(), unit: '' };
                    const value = parseFloat(rawValue);

                    if (!isNaN(value)) {
                        const record = {
                            device,
                            metric: mapped.type,
                            value,
                            unit: mapped.unit,
                            ipAddress,
                            timestamp: new Date().toISOString(),
                            source: 'mqtt'
                        };

                        const saved = await ReadingModel.saveFromRaw(record);
                        savedReadings.push(saved);
                        
                        if (io) {
                            io.emit('dataAdded', saved);
                        }
                    }
                }

                if (io && savedReadings.length > 0) {
                    io.emit('sensorData', savedReadings);
                    io.emit('deviceUpdated');
                }

                // Phát sự kiện cập nhật trạng thái Máy Bơm tới Dashboard
                if (data.pump_pwm !== undefined || data.cmd_ack || data.cmd_status || data.pump_status) {
                    if (io) {
                        io.emit('pumpStatusUpdate', {
                            pump_pwm: data.pump_pwm !== undefined ? parseFloat(data.pump_pwm) : 0,
                            cmd_ack: data.cmd_ack || 'OK',
                            cmd_status: data.cmd_status || 'Đã nhận lệnh từ website',
                            pump_status: data.pump_status || 'Đã thay đổi công suất bơm thành công',
                            alert_type: data.alert_type || null,
                            alert_title: data.alert_title || null,
                            alert_msg: data.alert_msg || null,
                            timestamp: new Date().toISOString()
                        });
                    }
                }

                // Phát sự kiện CẢNH BÁO VƯỢT NGƯỠNG trực tiếp lên Website
                if (data.alert_type) {
                    if (io) {
                        io.emit('systemAlert', {
                            id: Date.now(),
                            type: data.alert_type,
                            title: data.alert_title || '🚨 CẢNH BÁO HỆ THỐNG',
                            message: data.alert_msg || data.pump_status || 'Phát hiện sự cố vượt ngưỡng!',
                            level: data.alert_level || (data.alert_type === 'WATER_RESTORED' ? 'success' : 'danger'),
                            data: data,
                            timestamp: new Date().toISOString()
                        });
                    }
                } else {
                    // Tự động quét kiểm tra ngưỡng thông số
                    const tempVal = parseFloat(data.tem ?? data.temperature);
                    const humVal = parseFloat(data.hum ?? data.humidity);
                    const waterVal = parseFloat(data.water ?? data.waterLevel);

                    if (!isNaN(tempVal) && tempVal > 30.0) {
                        if (io) {
                            io.emit('systemAlert', {
                                id: Date.now() + 1,
                                type: 'TEMP_THRESHOLD',
                                title: '⚠️ CẢNH BÁO NHIỆT ĐỘ CAO',
                                message: `Nhiệt độ môi trường đạt ${tempVal.toFixed(1)}°C (Vượt ngưỡng 30.0°C)!`,
                                level: 'warning',
                                metric: 'TEMP',
                                value: tempVal,
                                timestamp: new Date().toISOString()
                            });
                        }
                    }

                    if (!isNaN(humVal) && humVal > 70.0) {
                        if (io) {
                            io.emit('systemAlert', {
                                id: Date.now() + 2,
                                type: 'HUM_THRESHOLD',
                                title: '⚠️ CẢNH BÁO ĐỘ ẨM CAO',
                                message: `Độ ẩm môi trường đạt ${humVal.toFixed(1)}% (Vượt ngưỡng 70.0%)!`,
                                level: 'warning',
                                metric: 'HUM',
                                value: humVal,
                                timestamp: new Date().toISOString()
                            });
                        }
                    }

                    if (!isNaN(waterVal) && waterVal >= 1) {
                        if (io) {
                            io.emit('systemAlert', {
                                id: Date.now() + 3,
                                type: 'WATER_BREACH',
                                title: '🚨 CẢNH BÁO MỰC NƯỚC (MỨC 1)',
                                message: 'Phát hiện ngập nước vượt ngưỡng an toàn (Mức 1)! Máy bơm đã tự động bật 100%.',
                                level: 'danger',
                                metric: 'WATER',
                                value: waterVal,
                                timestamp: new Date().toISOString()
                            });
                        }
                    }
                }

            } catch (e) {
                console.error('Error processing MQTT message:', e.message);
            }
        }
    });

    // Periodic Background Monitor: Check every 10s for devices inactive > 1 minute (60s)
    setInterval(() => {
        DeviceModel.checkInactivity((err, offlineDevices) => {
            if (!err && offlineDevices && offlineDevices.length > 0) {
                console.log(`\x1b[33m[Inactivity Monitor] ${offlineDevices.length} device(s) marked offline (>1 min no MQTT data)\x1b[0m`);
                if (io) {
                    io.emit('deviceUpdated');
                }
            }
        });
    }, 10000);
}

function publishMessage(topic, payloadStr) {
    if (aedesInstance) {
        aedesInstance.publish({
            topic: topic,
            payload: payloadStr,
            qos: 0,
            retain: false
        }, (err) => {
            if (err) console.error('Error publishing MQTT packet:', err);
            else console.log(`\x1b[35m[MQTT Server] Published packet to ${topic}:\x1b[0m`, payloadStr);
        });
    } else {
        console.warn('[MQTT Server] Aedes instance not initialized yet!');
    }
}

module.exports = startMqttServer;
module.exports.publishMessage = publishMessage;

