const db = require('../config/database');

const DeviceModel = {
    getAll: (callback) => {
        db.all('SELECT * FROM devices', callback);
    },

    getById: (id, callback) => {
        db.get('SELECT * FROM devices WHERE id = ?', [id], callback);
    },

    getByName: (name, callback) => {
        db.get('SELECT * FROM devices WHERE name = ?', [name], callback);
    },

    create: (data, callback) => {
        const { name, type, status, ip_address } = data;
        db.run(
            'INSERT INTO devices (name, type, status, ip_address) VALUES (?, ?, ?, ?)',
            [name, type, status || 'offline', ip_address],
            function(err) {
                callback(err, this ? this.lastID : null);
            }
        );
    },

    update: (id, data, callback) => {
        const { name, type, status, ip_address } = data;
        db.run(
            'UPDATE devices SET name = ?, type = ?, status = ?, ip_address = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [name, type, status, ip_address, id],
            callback
        );
    },

    delete: (id, callback) => {
        db.run('DELETE FROM devices WHERE id = ?', [id], callback);
    }
};

module.exports = DeviceModel;
