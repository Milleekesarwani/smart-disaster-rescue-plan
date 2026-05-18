module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`New client connected: ${socket.id}`);

    // Listen for new SOS alerts from mobile apps
    socket.on('send_sos', (data) => {
      console.log('Received SOS alert:', data);
      
      // Broadcast the SOS alert to the dashboard and other relevant clients
      // In a real scenario, this would also be saved to the database first
      io.emit('receive_sos', data);
    });

    // Listen for drone status updates
    socket.on('drone_update', (data) => {
      io.emit('receive_drone_update', data);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });
};
