const SensorModel = require('../models/sensorModel');

const SensorController = {
    getAll: (req, res) => {
        SensorModel.getAll((err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, data: rows });
        });
    },

    getByDevice: (req, res) => {
        SensorModel.getByDeviceId(req.params.device_id, (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, data: rows });
        });
    },

    create: (req, res) => {
        const { device_id, name } = req.body;
        if (!device_id || !name) {
            return res.status(400).json({ error: 'device_id and name are required' });
        }
        SensorModel.create(req.body, (err, id) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Sensor added', id });
            if (req.io) req.io.emit('sensorAdded', { id, ...req.body });
        });
    },

    update: (req, res) => {
        SensorModel.update(req.params.id, req.body, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Sensor updated' });
            if (req.io) req.io.emit('sensorUpdated', { id: req.params.id, ...req.body });
        });
    },

    delete: (req, res) => {
        SensorModel.delete(req.params.id, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Sensor deleted' });
            if (req.io) req.io.emit('sensorDeleted', { id: req.params.id });
        });
    }
};

module.exports = SensorController;
