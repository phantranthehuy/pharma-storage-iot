const express = require('express');
const http = require('http');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

// Import Services & Routes
const startSocketServer = require('./services/socketServer');
const startTcpServer = require('./services/tcpServer');
const startMqttServer = require('./services/mqttServer');
const apiRoutes = require('./routes/api');

// Config
const TCP_PORT = 9000;
const WEB_PORT = 3000;

// App Setup
const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.static('public'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Initialize Socket.IO
const io = startSocketServer(server);

// Make io available in routes
app.use((req, res, next) => {
    req.io = io;
    next();
});

// Routes
app.use('/api', apiRoutes);

// API 404 Handler - Return JSON for missing API routes
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found. Please restart the server to apply recent changes.' });
});

// Start TCP Server
startTcpServer(TCP_PORT, io);

// Start MQTT Server
startMqttServer(io);

// Error Handling
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ error: err.message });
});

// Start Web Server
// Lắng nghe trên tất cả các địa chỉ IP (0.0.0.0) thay vì chỉ localhost
server.listen(WEB_PORT, '0.0.0.0', () => {
    console.log(`\x1b[36mWeb server running at http://localhost:${WEB_PORT}\x1b[0m`);
    console.log(`\x1b[36mNetwork access: http://<Your-IP-Address>:${WEB_PORT}\x1b[0m`);
    console.log(`\x1b[36mAPI endpoints available at /api/...\x1b[0m`);
});

server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
        console.error(`\x1b[31mError: Port ${WEB_PORT} is already in use. Please stop other processes using this port.\x1b[0m`);
    } else {
        console.error('\x1b[31mServer error:\x1b[0m', e);
    }
});

