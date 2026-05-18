const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');

let mongoServer;

jest.setTimeout(60000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany();
  }
});

describe('Core API Endpoints', () => {
  describe('User Routes', () => {
    it('should register a new user successfully (201)', async () => {
      const res = await request(app)
        .post('/api/users')
        .send({
          name: 'Jane Doe',
          phone: '+19876543210'
        });
      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('_id');
      expect(res.body.name).toBe('Jane Doe');
    });

    it('should fail if required fields are missing (400)', async () => {
      const res = await request(app)
        .post('/api/users')
        .send({
          name: 'Jane Doe'
        });
      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toBe('Please add all fields');
    });

    it('should get an existing user by ID (200)', async () => {
      const user = await User.create({ name: 'Test', phone: '123' });
      const res = await request(app).get(`/api/users/${user._id}`);
      
      expect(res.statusCode).toEqual(200);
      expect(res.body.name).toBe('Test');
    });
  });

  describe('Resource Routes', () => {
    it('should return a list of shelters (200)', async () => {
      const res = await request(app).get('/api/resources/shelters');
      expect(res.statusCode).toEqual(200);
      expect(Array.isArray(res.body)).toBeTruthy();
      expect(res.body.length).toBeGreaterThan(0);
    });

    it('should return a list of hospitals (200)', async () => {
      const res = await request(app).get('/api/resources/hospitals');
      expect(res.statusCode).toEqual(200);
      expect(Array.isArray(res.body)).toBeTruthy();
      expect(res.body.length).toBeGreaterThan(0);
    });
  });
});
