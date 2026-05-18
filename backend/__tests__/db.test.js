const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Alert = require('../models/Alert');

jest.setTimeout(60000);

let mongoServer;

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

describe('Database Models & Schema Validation', () => {
  it('should create and save a User successfully', async () => {
    const validUser = new User({
      name: 'John Doe',
      phone: '+1234567890',
      location: {
        type: 'Point',
        coordinates: [-122.4194, 37.7749]
      }
    });
    const savedUser = await validUser.save();
    expect(savedUser._id).toBeDefined();
    expect(savedUser.name).toBe('John Doe');
    expect(savedUser.role).toBe('civilian');
  });

  it('should fail to save a User without required fields', async () => {
    const userWithoutRequiredFields = new User({ name: 'Jane Doe' });
    let err;
    try {
      await userWithoutRequiredFields.save();
    } catch (error) {
      err = error;
    }
    expect(err).toBeInstanceOf(mongoose.Error.ValidationError);
    expect(err.errors.phone).toBeDefined();
  });

  it('should create and save an Alert linked to a User', async () => {
    const user = new User({ name: 'Test User', phone: '123' });
    const savedUser = await user.save();

    const alert = new Alert({
      user: savedUser._id,
      type: 'SOS',
      location: {
        type: 'Point',
        coordinates: [-122.4, 37.7]
      }
    });
    const savedAlert = await alert.save();
    
    expect(savedAlert._id).toBeDefined();
    expect(savedAlert.user.toString()).toBe(savedUser._id.toString());
    expect(savedAlert.status).toBe('Active');
  });
});
