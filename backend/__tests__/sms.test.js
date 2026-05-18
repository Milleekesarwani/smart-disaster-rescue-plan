const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createServer } = require('http');
const { Server } = require('socket.io');
const Client = require('socket.io-client');

const { app } = require('../server');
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
  
  // Attach test socket instance to the app
  app.set('io', io);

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

afterEach(async () => {
  // Clean up database collections after each test to guarantee isolation
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany();
  }
  
  // Clean up socket event listeners to avoid test pollution
  clientSocket.off('receive_sos');
});

describe('Phase 5.2: SMS Gateway Integration Webhook Tests', () => {

  it('Should return 400 Bad Request if From or Body parameters are missing', async () => {
    const res = await request(httpServer)
      .post('/api/sms/incoming')
      .send({ From: '+19876543210' }); // missing Body

    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toContain("Missing 'From' or 'Body'");
  });

  it('Should return 400 Bad Request if the SMS body does not start with SDRP_SOS:', async () => {
    const res = await request(httpServer)
      .post('/api/sms/incoming')
      .send({
        From: '+19876543210',
        Body: 'HELP ME, there is a flood here!'
      });

    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toContain("Must start with 'SDRP_SOS:'");
  });

  it('Should return 400 Bad Request if the SMS payload contains fewer than 5 pipe parts', async () => {
    const res = await request(httpServer)
      .post('/api/sms/incoming')
      .send({
        From: '+19876543210',
        Body: 'SDRP_SOS:SOS_779|37.7749' // only 2 parts
      });

    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toContain("Insufficient parts");
  });

  it('Should return 400 Bad Request if coordinates are non-numeric strings', async () => {
    const res = await request(httpServer)
      .post('/api/sms/incoming')
      .send({
        From: '+19876543210',
        Body: 'SDRP_SOS:SOS_779|abc|xyz|Flood|Critical|Title|Description'
      });

    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toContain("Invalid coordinates");
  });

  it('Should successfully parse a valid SDRP offline SMS packet, create a new civilian User, save the Alert, and broadcast via WebSockets', (done) => {
    const phone = '+19876543210';
    // Format: SDRP_SOS:<id>|<lat>|<lng>|<type>|<severity>|<title>|<description>
    const smsBody = 'SDRP_SOS:SOS_999|37.7858|-122.4008|Flood|Critical|Flash Flood Evacuation|Water rising rapidly in living room.';

    // Listen for WebSocket broadcast trigger
    clientSocket.on('receive_sos', async (socketData) => {
      try {
        expect(socketData.type).toBe('SOS');
        expect(socketData.severity).toBe('critical');
        expect(socketData.title).toBe('Flash Flood Evacuation');
        expect(socketData.description).toBe('Water rising rapidly in living room.');
        expect(socketData.location).toEqual([-122.4008, 37.7858]); // [lng, lat]

        // 1. Verify User was auto-created in database
        const user = await User.findOne({ phone });
        expect(user).toBeDefined();
        expect(user.name).toBe('Civilian 3210');
        expect(user.role).toBe('civilian');

        // 2. Verify Alert was saved in database and linked to User
        const savedAlert = await Alert.findOne({ user: user._id });
        expect(savedAlert).toBeDefined();
        expect(savedAlert.type).toBe('SOS');
        expect(savedAlert.status).toBe('Active');
        expect(savedAlert.location.coordinates).toEqual([-122.4008, 37.7858]);

        done();
      } catch (err) {
        done(err);
      }
    });

    // Send HTTP POST simulating Twilio webhook payload (form-urlencoded or JSON)
    request(httpServer)
      .post('/api/sms/incoming')
      .send({ From: phone, Body: smsBody })
      .expect(201)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.status).toBe('success');
        expect(res.body.alert).toBeDefined();
        expect(res.body.alert.type).toBe('SOS');
        expect(res.body.alert.coordinates).toEqual([-122.4008, 37.7858]);
      });
  });

  it('Should map custom SMS types (like Medical/Evac) cleanly to MongoDB Alert schema enums', (done) => {
    const phone = '+17778889999';
    const smsBody = 'SDRP_SOS:SOS_888|37.7602|-122.4208|Medical Emergency|High|Broken Leg|Trapped under heavy bookcase.';

    // 1. Register the User in advance to verify find-or-create lookup behaves cleanly
    User.create({
      name: 'Existing Civilian',
      phone,
      role: 'civilian'
    }).then(() => {
      // Listen for WebSocket broadcast
      clientSocket.on('receive_sos', async (socketData) => {
        try {
          expect(socketData.type).toBe('Medical');
          expect(socketData.severity).toBe('high');
          expect(socketData.title).toBe('Broken Leg');

          // Check user is NOT duplicated and remains linked
          const userCount = await User.countDocuments({ phone });
          expect(userCount).toBe(1);

          const user = await User.findOne({ phone });
          expect(user.name).toBe('Existing Civilian');

          const alert = await Alert.findOne({ user: user._id });
          expect(alert.type).toBe('Medical');

          done();
        } catch (err) {
          done(err);
        }
      });

      // Send the SMS
      request(httpServer)
        .post('/api/sms/incoming')
        .send({ From: phone, Body: smsBody })
        .expect(201)
        .end((err) => {
          if (err) done(err);
        });
    });
  });
});
