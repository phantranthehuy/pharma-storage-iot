const express = require('express');
const router = express.Router();
const db = require('../config/database');

const DeviceController = require('../controllers/deviceController');
const SensorController = require('../controllers/sensorController');
const ReadingController = require('../controllers/readingController');
const ReadingModel = require('../models/readingModel');

// Devices
router.get('/devices', DeviceController.getAll);
router.get('/devices/:id', DeviceController.getById);
router.post('/devices', DeviceController.create);
router.put('/devices/:id', DeviceController.update);
router.delete('/devices/:id', DeviceController.delete);

// Sensors
router.get('/sensors', SensorController.getAll);
router.get('/sensors/:device_id', SensorController.getByDevice);
router.post('/sensors', SensorController.create);
router.put('/sensors/:id', SensorController.update);
router.delete('/sensors/:id', SensorController.delete);

// Data
router.get('/data', ReadingController.getRecent);
router.post('/data', ReadingController.create);

// Pump PWM Control endpoint (/api/pump/control)
router.post('/pump/control', (req, res) => {
    try {
        let duty = parseInt(req.body.duty);
        if (isNaN(duty)) {
            if (req.body.percent !== undefined) {
                const percent = Math.max(0, Math.min(100, parseFloat(req.body.percent)));
                duty = Math.round((percent * 255) / 100);
            } else if (req.body.params !== undefined) {
                duty = parseInt(req.body.params);
            } else if (req.body.pwm !== undefined) {
                duty = parseInt(req.body.pwm);
            }
        }

        if (isNaN(duty)) {
            return res.status(400).json({ success: false, error: 'Giá trị công suất PWM không hợp lệ (cần từ 0 đến 255)' });
        }

        duty = Math.max(0, Math.min(255, duty));
        const percent = Math.round((duty * 100) / 255);

        const payloadStr = JSON.stringify({
            method: 'setPumpPwm',
            params: duty,
            pump_pwm: duty,
            timestamp: new Date().toISOString()
        });

        // Broadcast qua MQTT Server
        const startMqttServer = require('../services/mqttServer');
        if (startMqttServer.publishMessage) {
            startMqttServer.publishMessage('v1/devices/me/rpc/request/1', payloadStr);
            startMqttServer.publishMessage('v1/devices/me/pump', payloadStr);
        }

        // Notify Web Clients qua Socket.IO
        if (req.io) {
            req.io.emit('pumpCommandSent', {
                duty: duty,
                percent: percent,
                status: 'SENT',
                message: `Đã phát gói tin MQTT tới ESP32: [setPwm=${duty} (${percent}%)]`,
                timestamp: new Date().toISOString()
            });
        }

        res.json({
            success: true,
            duty: duty,
            percent: percent,
            message: `Đã truyền thành công gói tin điều khiển máy bơm PWM (${duty}/255) tới ESP32!`
        });
    } catch (error) {
        console.error('Error in /api/pump/control:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ESP32 HTTP POST Telemetry endpoint (/api/sensor-data)
router.post('/sensor-data', async (req, res) => {
    try {
        const payload = req.body || {};
        const device = payload.device || 'ESP32_DEVICE_01';

        const metrics = [];
        if (payload.temperature !== undefined) metrics.push({ device, metric: 'TEMP', value: payload.temperature, unit: '°C' });
        if (payload.humidity !== undefined) metrics.push({ device, metric: 'HUM', value: payload.humidity, unit: '%' });
        if (payload.waterLevel !== undefined) metrics.push({ device, metric: 'WATER', value: payload.waterLevel, unit: 'level' });
        if (payload.tem !== undefined) metrics.push({ device, metric: 'TEMP', value: payload.tem, unit: '°C' });
        if (payload.hum !== undefined) metrics.push({ device, metric: 'HUM', value: payload.hum, unit: '%' });
        if (payload.water !== undefined) metrics.push({ device, metric: 'WATER', value: payload.water, unit: 'level' });

        const savedReadings = [];
        for (const item of metrics) {
            const saved = await ReadingModel.saveFromRaw({ ...item, timestamp: new Date().toISOString(), source: 'http' });
            savedReadings.push(saved);
            if (req.io) {
                req.io.emit('dataAdded', saved);
            }
        }

        if (req.io && savedReadings.length > 0) {
            req.io.emit('sensorData', payload);
        }

        if (payload.pump_pwm !== undefined || payload.cmd_ack || payload.cmd_status || payload.pump_status) {
            if (req.io) {
                req.io.emit('pumpStatusUpdate', {
                    pump_pwm: payload.pump_pwm !== undefined ? parseFloat(payload.pump_pwm) : 0,
                    cmd_ack: payload.cmd_ack || 'OK',
                    cmd_status: payload.cmd_status || 'Đã nhận lệnh từ website',
                    pump_status: payload.pump_status || 'Đã thay đổi công suất bơm thành công',
                    alert_type: payload.alert_type || null,
                    alert_title: payload.alert_title || null,
                    alert_msg: payload.alert_msg || null,
                    timestamp: new Date().toISOString()
                });
            }
        }

        // Phát sự kiện CẢNH BÁO VƯỢT NGƯỠNG trực tiếp lên Website
        if (payload.alert_type) {
            if (req.io) {
                req.io.emit('systemAlert', {
                    id: Date.now(),
                    type: payload.alert_type,
                    title: payload.alert_title || '🚨 CẢNH BÁO HỆ THỐNG',
                    message: payload.alert_msg || payload.pump_status || 'Phát hiện sự cố vượt ngưỡng!',
                    level: payload.alert_level || (payload.alert_type === 'WATER_RESTORED' ? 'success' : 'danger'),
                    data: payload,
                    timestamp: new Date().toISOString()
                });
            }
        } else {
            const tempVal = parseFloat(payload.tem ?? payload.temperature);
            const humVal = parseFloat(payload.hum ?? payload.humidity);
            const waterVal = parseFloat(payload.water ?? payload.waterLevel);

            if (!isNaN(tempVal) && tempVal > 30.0) {
                if (req.io) {
                    req.io.emit('systemAlert', {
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
                if (req.io) {
                    req.io.emit('systemAlert', {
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
                if (req.io) {
                    req.io.emit('systemAlert', {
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

        res.json({ success: true, count: savedReadings.length });
    } catch (error) {
        console.error('Error in /api/sensor-data:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// System Info
router.get('/system/info', (req, res) => {
    res.json({
        success: true,
        data: {
            uptime: process.uptime(),
            version: '1.0.0',
            nodeVersion: process.version,
            platform: process.platform,
            memoryUsage: process.memoryUsage()
        }
    });
});

// System Reset
router.post('/reset-data', (req, res) => {
    console.log('Reset API called');
    try {
        db.serialize(() => {
            // Drop tables to ensure schema is reset (including constraints)
            db.run("DROP TABLE IF EXISTS sensor_data");
            db.run("DROP TABLE IF EXISTS sensors");
            db.run("DROP TABLE IF EXISTS devices", (err) => {
                if (err) {
                    console.error('Error dropping tables:', err);
                    res.status(500).json({ success: false, error: err.message });
                } else {
                    console.log('All tables dropped successfully');
                    
                    // Re-initialize schema
                    if (typeof db.initSchema === 'function') {
                        db.initSchema();
                        console.log('Schema re-initialized');
                    }

                    // Clear in-memory caches in ReadingModel so new data triggers re-creation of sensors/devices
                    ReadingModel.clearCache();
                    
                    res.json({ success: true, message: 'All system data has been reset and schema updated.' });
                    // Notify all connected clients
                    if (req.io) {
                        console.log('Emitting systemReset event');
                        req.io.emit('systemReset');
                    }
                }
            });
        });
    } catch (error) {
        console.error('Catch error in reset-data:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
