const db = require('../config/database');

const SensorModel = {
    getAll: (callback) => {
        db.all('SELECT * FROM sensors', callback);
    },

    getByDeviceId: (deviceId, callback) => {
        db.all('SELECT * FROM sensors WHERE device_id = ?', [deviceId], callback);
    },

    getByDeviceAndType: (deviceId, sensorType, callback) => {
        db.get('SELECT * FROM sensors WHERE device_id = ? AND sensor_type = ?', [deviceId, sensorType], callback);
    },

    create: (data, callback) => {
        const { device_id, name, sensor_type, unit, min_value, max_value } = data;
        db.run(
            'INSERT INTO sensors (device_id, name, sensor_type, unit, min_value, max_value) VALUES (?, ?, ?, ?, ?, ?)',
            [device_id, name, sensor_type, unit, min_value, max_value],
            function(err) {
                callback(err, this ? this.lastID : null);
            }
        );
    },

    update: (id, data, callback) => {
        const { device_id, name, sensor_type, unit, min_value, max_value } = data;
        db.run(
            'UPDATE sensors SET device_id = ?, name = ?, sensor_type = ?, unit = ?, min_value = ?, max_value = ? WHERE id = ?',
            [device_id, name, sensor_type, unit, min_value, max_value, id],
            callback
        );
    },

    delete: (id, callback) => {
        db.run('DELETE FROM sensors WHERE id = ?', [id], callback);
    }
};

module.exports = SensorModel;
