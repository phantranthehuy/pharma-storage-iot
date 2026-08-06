const db = require('../config/database');

const DeviceModel = {
    getAll: (callback) => {
        // Automatically mark devices offline if no data sent for over 1 minute (60s)
        db.run(
            `UPDATE devices SET status = 'offline' WHERE status = 'online' AND (strftime('%s', 'now') - strftime('%s', updated_at)) > 60`,
            () => {
                db.all('SELECT * FROM devices', callback);
            }
        );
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
            'INSERT INTO devices (name, type, status, ip_address, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
            [name, type, status || 'online', ip_address],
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

    touchActivity: (name, ipAddress, callback) => {
        if (ipAddress) {
            db.run(
                `UPDATE devices SET status = 'online', ip_address = ?, updated_at = CURRENT_TIMESTAMP WHERE name = ?`,
                [ipAddress, name],
                callback
            );
        } else {
            db.run(
                `UPDATE devices SET status = 'online', updated_at = CURRENT_TIMESTAMP WHERE name = ?`,
                [name],
                callback
            );
        }
    },

    setStatusByName: (name, status, callback) => {
        db.run(
            `UPDATE devices SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE name = ?`,
            [status, name],
            callback
        );
    },

    checkInactivity: (callback) => {
        // Find devices that were online but haven't updated in > 60 seconds
        db.all(
            `SELECT * FROM devices WHERE status = 'online' AND (strftime('%s', 'now') - strftime('%s', updated_at)) > 60`,
            (err, rows) => {
                if (err || !rows || rows.length === 0) {
                    if (callback) callback(err, []);
                    return;
                }
                // Mark them offline
                db.run(
                    `UPDATE devices SET status = 'offline' WHERE status = 'online' AND (strftime('%s', 'now') - strftime('%s', updated_at)) > 60`,
                    (updateErr) => {
                        if (callback) callback(updateErr, rows);
                    }
                );
            }
        );
    },

    delete: (id, callback) => {
        db.run('DELETE FROM devices WHERE id = ?', [id], callback);
    }
};

module.exports = DeviceModel;
