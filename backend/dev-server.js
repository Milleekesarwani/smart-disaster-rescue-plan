require('dotenv').config();
const { MongoMemoryServer } = require('mongodb-memory-server');

async function startDevServer() {
  console.log('Starting In-Memory MongoDB Server for development...');
  try {
    const mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    console.log(`In-Memory MongoDB started at: ${uri}`);
    
    // Set MONGO_URI so server.js can connect to it
    process.env.MONGO_URI = uri;

    // Import the server and connectDB function
    const { server } = require('./server');
    const { connectDB } = require('./config/db');
    const PORT = process.env.PORT || 5000;

    // Connect to database and start server
    await connectDB(uri);
    server.listen(PORT, () => {
      console.log(`Backend Server running in development mode on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to initialize In-Memory MongoDB & Server:', error);
    process.exit(1);
  }
}

startDevServer();
