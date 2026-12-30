const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../data/data.db');

if (fs.existsSync(DB_FILE)) {
    fs.unlinkSync(DB_FILE);
    console.log('✓ Database cũ đã được xóa');
} else {
    console.log('✓ Database không tồn tại, khởi tạo cơ sở dữ liệu mới');
}

// Khởi tạo database mới
require('../config/database');
console.log('✓ Database mới đã được khởi tạo');
