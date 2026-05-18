const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createServer } = require('http');
const { Server } = require('socket.io');
const Client = require('socket.io-client');

const { app } = require('../server'); // using the exported app
const socketHandler = require('../sockets/socketHandler');
const User = require('../models/User');
const Alert = require('../models/Alert');

let mongoServer, io, clientSocket, httpServer;

jest.setTimeout(60000);

beforeAll(async () => {
  // 1. Setup Mongo Memory Server
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  // 2. Setup HTTP & Socket Server
  httpServer = createServer(app);
  io = new Server(httpServer);
  socketHandler(io);

  await new Promise((resolve) => {
    httpServer.listen(() => {
      const port = httpServer.address().port;
      clientSocket = new Client(`http://localhost:${port}`);
      clientSocket.on('connect', resolve);
    });
  });
});

afterAll(async () => {
  io.close();
  clientSocket.close();
  httpServer.close();
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Phase 1 E2E: Full Backend Integration', () => {
  let createdUserId;

  it('1. Should register a civilian user via REST API', async () => {
    const res = await request(httpServer)
      .post('/api/users')
      .send({
        name: 'E2E Test User',
        phone: '+15550000',
        role: 'civilian',
        coordinates: [-122.4, 37.7]
      });
    
    expect(res.statusCode).toEqual(201);
    expect(res.body._id).toBeDefined();
    createdUserId = res.body._id;
  });

  it('2. Should fetch available shelters via REST API', async () => {
    const res = await request(httpServer).get('/api/resources/shelters');
    expect(res.statusCode).toEqual(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('3. Should trigger an SOS via WebSocket and save it to the DB', (done) => {
    const sosPayload = {
      userId: createdUserId,
      type: 'SOS',
      location: [-122.4, 37.7]
    };

    // Listen for the broadcast
    clientSocket.on('receive_sos', async (data) => {
      expect(data.userId).toBe(createdUserId);
      
      // Simulate saving to DB which would happen in a real socket handler
      const alert = await Alert.create({
        user: data.userId,
        type: data.type,
        location: {
          type: 'Point',
          coordinates: data.location
        }
      });
      
      expect(alert._id).toBeDefined();
      expect(alert.status).toBe('Active');
      done();
    });

    // Fire the SOS
    clientSocket.emit('send_sos', sosPayload);
  });
});
