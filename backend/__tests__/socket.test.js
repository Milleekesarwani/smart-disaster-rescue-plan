const { createServer } = require('http');
const { Server } = require('socket.io');
const Client = require('socket.io-client');
const socketHandler = require('../sockets/socketHandler');

describe('Real-Time Communication (Socket.io)', () => {
  let io, serverSocket, clientSocket;

  beforeAll((done) => {
    const httpServer = createServer();
    io = new Server(httpServer);
    
    socketHandler(io);

    httpServer.listen(() => {
      const port = httpServer.address().port;
      clientSocket = new Client(`http://localhost:${port}`);
      io.on('connection', (socket) => {
        serverSocket = socket;
      });
      clientSocket.on('connect', done);
    });
  });

  afterAll(() => {
    io.close();
    clientSocket.close();
  });

  it('should receive an SOS alert broadcast', (done) => {
    const testSosData = {
      userId: '123',
      location: [-122.4, 37.7],
      type: 'SOS'
    };

    // Client listens for the broadcasted SOS
    clientSocket.on('receive_sos', (data) => {
      expect(data.userId).toBe(testSosData.userId);
      expect(data.type).toBe('SOS');
      done();
    });

    // Client emits a new SOS alert
    clientSocket.emit('send_sos', testSosData);
  });

  it('should handle drone updates', (done) => {
    const testDroneData = {
      droneId: 'alpha-1',
      status: 'active',
      battery: 89
    };

    clientSocket.on('receive_drone_update', (data) => {
      expect(data.droneId).toBe('alpha-1');
      expect(data.battery).toBe(89);
      done();
    });

    clientSocket.emit('drone_update', testDroneData);
  });
});
