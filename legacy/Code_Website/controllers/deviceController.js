const DeviceModel = require('../models/deviceModel');

const DeviceController = {
    getAll: (req, res) => {
        DeviceModel.getAll((err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, data: rows });
        });
    },

    getById: (req, res) => {
        DeviceModel.getById(req.params.id, (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!row) return res.status(404).json({ error: 'Device not found' });
            res.json({ success: true, data: row });
        });
    },

    create: (req, res) => {
        const { name, type } = req.body;
        if (!name || !type) {
            return res.status(400).json({ error: 'Name and type are required' });
        }
        DeviceModel.create(req.body, (err, id) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Device added', id });
            
            // Emit event if io is attached to req (middleware)
            if (req.io) req.io.emit('deviceAdded', { id, ...req.body });
        });
    },

    update: (req, res) => {
        DeviceModel.update(req.params.id, req.body, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Device updated' });
            if (req.io) req.io.emit('deviceUpdated', { id: req.params.id, ...req.body });
        });
    },

    delete: (req, res) => {
        DeviceModel.delete(req.params.id, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Device deleted' });
            if (req.io) req.io.emit('deviceDeleted', { id: req.params.id });
        });
    }
};

module.exports = DeviceController;
