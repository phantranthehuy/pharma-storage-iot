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

function startMqttServer(io) {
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

module.exports = startMqttServer;
