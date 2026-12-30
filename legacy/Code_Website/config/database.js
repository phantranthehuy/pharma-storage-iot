const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '../data');
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_FILE = path.join(DATA_DIR, 'data.db');

const db = new sqlite3.Database(DB_FILE, (err) => {
    if (err) console.error('Database error:', err);
    else console.log('\x1b[32mConnected to SQLite database\x1b[0m');
});

const initSchema = () => {
    db.serialize(() => {
        // Devices Table
        db.run(`CREATE TABLE IF NOT EXISTS devices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            type TEXT NOT NULL,
            status TEXT DEFAULT 'offline',
            ip_address TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Sensors Table
        db.run(`CREATE TABLE IF NOT EXISTS sensors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            device_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            sensor_type TEXT,
            unit TEXT,
            min_value REAL,
            max_value REAL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(device_id) REFERENCES devices(id),
            UNIQUE(device_id, sensor_type)
        )`);

        // Data Table
        db.run(`CREATE TABLE IF NOT EXISTS sensor_data (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sensor_id INTEGER NOT NULL,
            value REAL NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(sensor_id) REFERENCES sensors(id)
        )`);
    });
};

// Enable foreign keys and initialize tables after connection
db.serialize(() => {
    db.run('PRAGMA foreign_keys = ON;', (err) => {
        if (err) console.error('Failed to enable foreign keys:', err);
        else console.log('PRAGMA foreign_keys = ON');
    });

    // Initialize Tables
    initSchema();
});

// Simple connection health-check returning a Promise
db.checkConnection = () => {
    return new Promise((resolve, reject) => {
        db.get('SELECT 1 AS ok', (err, row) => {
            if (err) return reject(err);
            resolve(!!row);
        });
    });
};

db.initSchema = initSchema;

module.exports = db;
