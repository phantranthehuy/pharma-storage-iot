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
