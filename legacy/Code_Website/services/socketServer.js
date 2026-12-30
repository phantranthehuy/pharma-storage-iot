const socketIO = require('socket.io');

function startSocketServer(httpServer) {
    const io = socketIO(httpServer, { cors: { origin: "*" } });

    io.on('connection', (socket) => {
        console.log('\x1b[32mWeb client connected\x1b[0m');

        socket.on('disconnect', () => {
            console.log('\x1b[31mWeb client disconnected\x1b[0m');
        });

        socket.on('updateSensorData', (data) => {
            console.log('\x1b[36mSensor data update:\x1b[0m', data);
            io.emit('sensorDataUpdate', data);
        });
    });

    return io;
}

module.exports = startSocketServer;
