const ReadingModel = require('../models/readingModel');

const ReadingController = {
    getRecent: (req, res) => {
        const { sensorId } = req.query;
        // Default limit 10000 as requested previously
        const limit = 10000;
        
        ReadingModel.getRecent(limit, sensorId, (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, data: rows });
        });
    },

    create: (req, res) => {
        const { sensor_id, value } = req.body;
        if (!sensor_id || value === undefined) {
            return res.status(400).json({ error: 'sensor_id and value are required' });
        }

        ReadingModel.create(req.body, (err, id) => {
            if (err) return res.status(500).json({ error: err.message });
            
            const newRecord = { 
                sensor_id, 
                value, 
                id, 
                timestamp: new Date().toISOString() 
            };
            
            res.json({ success: true, message: 'Data saved', id });
            if (req.io) req.io.emit('dataAdded', newRecord);
        });
    }
};

module.exports = ReadingController;
