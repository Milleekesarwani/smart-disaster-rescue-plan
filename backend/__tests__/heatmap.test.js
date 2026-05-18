const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createServer } = require('http');
const { Server } = require('socket.io');
const Client = require('socket.io-client');

const { app } = require('../server');
const socketHandler = require('../sockets/socketHandler');
const User = require('../models/User');
const Report = require('../models/Report');
const Alert = require('../models/Alert');
const DroneDetection = require('../models/DroneDetection');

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
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany();
  }
  clientSocket.off('receive_sos');
  clientSocket.off('heatmap_update');
});

describe('Phase 5.3: Cohesive Heatmap Aggregation Engine Integration Tests', () => {

  describe('POST /api/heatmap/reports', () => {
    it('Should return 400 if required fields are missing', async () => {
      const res = await request(httpServer)
        .post('/api/heatmap/reports')
        .send({ phone: '+1234567890' }); // missing coordinates, type, description
      
      expect(res.statusCode).toEqual(400);
      expect(res.body.error).toContain("Missing required fields");
    });

    it('Should save the civilian report, create the user if first-time, and emit receive_sos & heatmap_update', (done) => {
      const payload = {
        phone: '+15551234',
        disasterType: 'Flood',
        description: 'Bridges flooded over at North Ridge.',
        coordinates: [-122.4194, 37.7749]
      };

      let receiveSosFired = false;
      let heatmapUpdateFired = false;

      const checkDone = () => {
        if (receiveSosFired && heatmapUpdateFired) {
          done();
        }
      };

      clientSocket.on('receive_sos', (data) => {
        expect(data.type).toBe('Flood');
        expect(data.description).toBe(payload.description);
        expect(data.location).toEqual(payload.coordinates);
        receiveSosFired = true;
        checkDone();
      });

      clientSocket.on('heatmap_update', (data) => {
        expect(data.trigger).toBe('report_added');
        heatmapUpdateFired = true;
        checkDone();
      });

      request(httpServer)
        .post('/api/heatmap/reports')
        .send(payload)
        .expect(201)
        .end((err, res) => {
          if (err) return done(err);
          expect(res.body.status).toBe('success');
          expect(res.body.report).toBeDefined();
        });
    });
  });

  describe('POST /api/heatmap/drone-detections', () => {
    it('Should register the drone detection and emit heatmap_update', (done) => {
      const payload = {
        droneId: 'alpha-1',
        className: 'person',
        confidence: 0.94,
        coordinates: [-122.4094, 37.7849]
      };

      clientSocket.on('heatmap_update', async (data) => {
        try {
          expect(data.trigger).toBe('drone_detection_added');
          
          // Verify saved in DB
          const savedDet = await DroneDetection.findOne({ class: 'person' });
          expect(savedDet).toBeDefined();
          expect(savedDet.confidence).toBe(0.94);
          expect(savedDet.location.coordinates).toEqual([-122.4094, 37.7849]);
          done();
        } catch (err) {
          done(err);
        }
      });

      request(httpServer)
        .post('/api/heatmap/drone-detections')
        .send(payload)
        .expect(201)
        .end((err) => {
          if (err) done(err);
        });
    });
  });

  describe('GET /api/heatmap (Aggregation Engine)', () => {
    it('Should successfully merge mobile app reports, SMS alerts, and AI drone detections into a single normalized heatmap coordinate list', async () => {
      // 1. Setup concurrent data from different sources
      
      // Source A: Mobile app crowd report
      const userA = await User.create({ name: 'App Reporter', phone: '+1111111111' });
      await Report.create({
        user: userA._id,
        disasterType: 'Fire',
        description: 'Forest fire nearing residential sector.',
        location: { type: 'Point', coordinates: [-122.44, 37.75] }
      });

      // Source B: SMS fallback report
      const userB = await User.create({ name: 'Civilian 9999', phone: '+1999999999' });
      await Alert.create({
        user: userB._id,
        type: 'SOS',
        status: 'Active',
        location: { type: 'Point', coordinates: [-122.42, 37.78] }
      });

      // Source C: AI Drone detection
      await DroneDetection.create({
        droneId: 'drone-beta',
        class: 'flood',
        confidence: 0.95,
        location: { type: 'Point', coordinates: [-122.40, 37.79] }
      });

      // 2. Query heatmap aggregation
      const res = await request(httpServer)
        .get('/api/heatmap')
        .expect(200);

      expect(res.body.status).toBe('success');
      expect(res.body.count).toBe(3);
      
      const points = res.body.points;
      
      // Assert Source A (Mobile App Report) was normalized correctly
      const mobileAppPoint = points.find(p => p.source === 'mobile_app' && p.type === 'Fire');
      expect(mobileAppPoint).toBeDefined();
      expect(mobileAppPoint.lat).toBe(37.75);
      expect(mobileAppPoint.lng).toBe(-122.44);
      expect(mobileAppPoint.severity).toBe('high');
      expect(mobileAppPoint.intensity).toBe(2);

      // Assert Source B (SMS SOS Alert) was normalized correctly
      const smsPoint = points.find(p => p.source === 'sms');
      expect(smsPoint).toBeDefined();
      expect(smsPoint.type).toBe('SOS');
      expect(smsPoint.lat).toBe(37.78);
      expect(smsPoint.lng).toBe(-122.42);
      expect(smsPoint.severity).toBe('critical');
      expect(smsPoint.intensity).toBe(3);

      // Assert Source C (AI Drone Detection) was normalized correctly
      const dronePoint = points.find(p => p.source === 'drone_ai');
      expect(dronePoint).toBeDefined();
      expect(dronePoint.type).toContain('AI Drone');
      expect(dronePoint.lat).toBe(37.79);
      expect(dronePoint.lng).toBe(-122.40);
      expect(dronePoint.severity).toBe('critical');
      expect(dronePoint.intensity).toBe(3); // confidence 0.95 yields weight 3
    });
  });
});
