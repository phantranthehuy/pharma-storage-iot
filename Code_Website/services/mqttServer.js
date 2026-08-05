const aedes = require('aedes')();
const net = require('net');
const ReadingModel = require('../models/readingModel');
const DeviceModel = require('../models/deviceModel');
const SensorModel = require('../models/sensorModel');

const MQTT_PORT = 1883;

// Mapping from Firmware JSON keys to Database Sensor Types
const METRIC_MAPPING = {
    'tem': 'TEMP',
    'hum': 'HUM',
    'water': 'WATER' // Assuming you might add this later
};

const SENSOR_UNIT_MAP = {
    'TEMP': '°C',
    'HUM': '%',
    'WATER': 'level'
};

function startMqttServer(io) {
    const server = net.createServer(aedes.handle);

    server.listen(MQTT_PORT, function () {
        console.log(`\x1b[36mMQTT Broker running on port ${MQTT_PORT}\x1b[0m`);
    });

    // Authentication (Optional - Accept all for now)
    aedes.authenticate = function (client, username, password, callback) {
        // You can check username here if needed. 
        // Firmware uses username "r9tubdVh6ELkB6uDtyoX"
        client.deviceId = username || 'unknown_device';
        callback(null, true);
    };

    // Handle Published Messages
    aedes.on('publish', async function (packet, client) {
        if (!client) return; // Ignore internal messages

        const topic = packet.topic;
        const payload = packet.payload.toString();

        // Only process telemetry topic
        if (topic === 'v1/devices/me/telemetry') {
            console.log(`\x1b[36mMQTT Received from ${client.deviceId}:\x1b[0m`, payload);

            try {
                const data = JSON.parse(payload);
                const deviceName = client.deviceId; // Use username as Device Name/ID

                // Ensure Device Exists
                let deviceId = await getOrCreateDevice(deviceName);

                // Process each key in the JSON
                for (const [key, value] of Object.entries(data)) {
                    const sensorType = METRIC_MAPPING[key];
                    if (sensorType) {
                        // Ensure Sensor Exists
                        const sensorId = await getOrCreateSensor(deviceId, sensorType);
                        
                        // Save Data
                        const record = {
                            sensor_id: sensorId,
                            value: parseFloat(value),
                            timestamp: new Date().toISOString()
                        };

                        ReadingModel.create(record, (err, id) => {
                            if (!err) {
                                // Emit to Frontend via Socket.IO
                                io.emit('dataAdded', { ...record, id, device: deviceName, metric: sensorType });
                            }
                        });
                    }
                }

            } catch (e) {
                console.error('Error processing MQTT message:', e);
            }
        }
    });
}

// Helper: Get or Create Device
function getOrCreateDevice(name) {
    return new Promise((resolve, reject) => {
        // Check cache or DB (Simplified for this example)
        // In a real app, use DeviceModel. But DeviceModel is callback based.
        // Let's use a direct DB query for speed here or wrap DeviceModel.
        
        // For now, let's assume we just use a hardcoded ID or look it up.
        // To keep it simple and robust, let's just use the existing DeviceModel logic
        // But since DeviceModel is callback based, we wrap it.
        
        // Quick hack: Check if we have a cache in ReadingModel (not exposed).
        // Let's just query DB directly using the db object from config.
        const db = require('../config/database');
        
        db.get('SELECT id FROM devices WHERE name = ?', [name], (err, row) => {
            if (err) return reject(err);
            if (row) return resolve(row.id);
            
            // Create
            db.run('INSERT INTO devices (name, type, status) VALUES (?, ?, ?)', [name, 'ESP32-MQTT', 'online'], function(err) {
                if (err) return reject(err);
                resolve(this.lastID);
            });
        });
    });
}

// Helper: Get or Create Sensor
function getOrCreateSensor(deviceId, type) {
    return new Promise((resolve, reject) => {
        const db = require('../config/database');
        const name = `${type} Sensor`;
        const unit = SENSOR_UNIT_MAP[type] || '';

        db.get('SELECT id FROM sensors WHERE device_id = ? AND sensor_type = ?', [deviceId, type], (err, row) => {
            if (err) return reject(err);
            if (row) return resolve(row.id);

            // Create
            db.run('INSERT INTO sensors (device_id, name, sensor_type, unit) VALUES (?, ?, ?, ?)', 
                [deviceId, name, type, unit], function(err) {
                if (err) return reject(err);
                resolve(this.lastID);
            });
        });
    });
}

module.exports = startMqttServer;
