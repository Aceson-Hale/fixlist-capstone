import mongoose from 'mongoose';

// Always this database, whatever name is in MONGODB_URI, so the capstone
// can never touch the older FixList data.
const DB_NAME = 'fixlist-capstone';
const RETRY_DELAY_MS = 5000;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MongoDB: MONGODB_URI is not set');
    return;
  }

  try {
    await mongoose.connect(uri, { dbName: DB_NAME, serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB connected: database "${mongoose.connection.name}"`);
  } catch (err) {
    console.error(`MongoDB connection failed: ${err.message}`);
    // Mongoose doesn't retry a failed first connection, so try again ourselves
    setTimeout(connectDB, RETRY_DELAY_MS);
  }
}
