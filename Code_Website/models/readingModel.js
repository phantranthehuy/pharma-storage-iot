const db = require('../config/database');
const DeviceModel = require('./deviceModel');
const SensorModel = require('./sensorModel');

// Caches to avoid frequent DB lookups during high-speed TCP data ingestion
const deviceIdCache = new Map();
const sensorIdCache = new Map(); // Key: "deviceId_sensorType"

const ReadingModel = {
    getRecent: (limit, sensorId, callback) => {
        let query = `SELECT sd.*, s.name as sensor_name, d.name as device_name 
                     FROM sensor_data sd 
                     JOIN sensors s ON sd.sensor_id = s.id 
                     JOIN devices d ON s.device_id = d.id 
                     WHERE 1=1`;
        const params = [];
        
        if (sensorId) {
            query += ` AND sd.sensor_id = ?`;
            params.push(sensorId);
        }
        
        query += ` ORDER BY sd.timestamp DESC LIMIT ?`;
        params.push(limit);
        
        db.all(query, params, (err, rows) => {
            if (err) return callback(err);
            callback(null, rows.reverse());
        });
    },

    create: (data, callback) => {
        const { sensor_id, value, timestamp } = data;
        const ts = timestamp || new Date().toISOString();
        
        db.run(
            'INSERT INTO sensor_data (sensor_id, value, timestamp) VALUES (?, ?, ?)',
            [sensor_id, value, ts],
            function(err) {
                if (err) return callback(err);
                const newId = this.lastID;
                
                // Sliding window cleanup (keep max 10000 records)
                // This is a simple cleanup strategy. For production, a cron job or separate cleanup process is better.
                db.get('SELECT COUNT(*) as count FROM sensor_data', (countErr, countRow) => {
                    if (!countErr && countRow && countRow.count > 10000) {
                        db.run('DELETE FROM sensor_data WHERE id = (SELECT id FROM sensor_data ORDER BY id ASC LIMIT 1)');
                    }
                });

                callback(null, newId);
            }
        );
    },

    // Helper to resolve device/sensor IDs and save reading from TCP/MQTT
    saveFromRaw: (reading) => {
        return new Promise((resolve, reject) => {
            // 1. Resolve Device ID
            const resolveDevice = (cb) => {
                // Refresh updated_at and set status online for active device
                DeviceModel.touchActivity(reading.device, reading.ipAddress || reading.ip_address);

                if (deviceIdCache.has(reading.device)) return cb(null, deviceIdCache.get(reading.device));
                
                DeviceModel.getByName(reading.device, (err, row) => {
                    if (err) return cb(err);
                    if (row) {
                        deviceIdCache.set(reading.device, row.id);
                        return cb(null, row.id);
                    }
                    // Create if not exists
                    DeviceModel.create({ name: reading.device, type: 'ESP32', status: 'online' }, (err, newId) => {
                        if (err) {
                            // If unique constraint failed, try fetching again (race condition fallback)
                            if (err.code === 'SQLITE_CONSTRAINT') {
                                return DeviceModel.getByName(reading.device, (retryErr, row) => {
                                    if (retryErr) return cb(retryErr);
                                    if (row) {
                                        deviceIdCache.set(reading.device, row.id);
                                        return cb(null, row.id);
                                    }
                                    return cb(err);
                                });
                            }
                            return cb(err);
                        }
                        deviceIdCache.set(reading.device, newId);
                        cb(null, newId);
                    });
                });
            };

            resolveDevice((err, deviceId) => {
                if (err) return reject(err);

                // 2. Resolve Sensor ID
                const key = `${deviceId}_${reading.metric}`;
                const resolveSensor = (cb) => {
                    if (sensorIdCache.has(key)) return cb(null, sensorIdCache.get(key));

                    SensorModel.getByDeviceAndType(deviceId, reading.metric, (err, row) => {
                        if (err) return cb(err);
                        if (row) {
                            sensorIdCache.set(key, row.id);
                            return cb(null, row.id);
                        }
                        // Create if not exists
                        const name = `Cảm biến ${reading.metric}`;
                        SensorModel.create({ 
                            device_id: deviceId, 
                            name: name, 
                            sensor_type: reading.metric, 
                            unit: reading.unit 
                        }, (err, newId) => {
                            if (err) {
                                // If unique constraint failed, try fetching again
                                if (err.code === 'SQLITE_CONSTRAINT') {
                                    return SensorModel.getByDeviceAndType(deviceId, reading.metric, (retryErr, row) => {
                                        if (retryErr) return cb(retryErr);
                                        if (row) {
                                            sensorIdCache.set(key, row.id);
                                            return cb(null, row.id);
                                        }
                                        return cb(err);
                                    });
                                }
                                return cb(err);
                            }
                            sensorIdCache.set(key, newId);
                            cb(null, newId);
                        });
                    });
                };

                resolveSensor((err, sensorId) => {
                    if (err) return reject(err);

                    // 3. Save Data
                    ReadingModel.create({ 
                        sensor_id: sensorId, 
                        value: reading.value,
                        timestamp: reading.timestamp // Pass the timestamp from TCP payload
                    }, (err, newId) => {
                        if (err) return reject(err);
                        
                        // Return enriched reading for realtime emission
                        resolve({
                            ...reading,
                            sensor_id: sensorId,
                            sensorId: sensorId, // CamelCase for frontend
                            id: newId
                        });
                    });
                });
            });
        });
    },

    clearCache: () => {
        deviceIdCache.clear();
        sensorIdCache.clear();
        console.log('ReadingModel caches cleared');
    }
};

module.exports = ReadingModel;
