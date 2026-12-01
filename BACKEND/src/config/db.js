const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // ignore
}
const mongoose = require('mongoose');

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tirtha_db';
  const localFallback = 'mongodb://127.0.0.1:27017/tirtha_db';

  try {
    const conn = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB Connected to: ${conn.connection.host}/${conn.connection.name}`);
  } catch (primaryError) {
    console.warn(`⚠️ Primary MongoDB connection failed (${primaryError.message}). Attempting fallback to local MongoDB...`);
    try {
      const localConn = await mongoose.connect(localFallback, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log(`✅ Fallback to Local MongoDB Connected: ${localConn.connection.host}/${localConn.connection.name}`);
    } catch (localError) {
      console.error(`❌ Both primary and local MongoDB connections failed: ${localError.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
