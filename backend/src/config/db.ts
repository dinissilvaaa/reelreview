import mongoose from 'mongoose';

/**
 * Connects to MongoDB. Throws if the database cannot be reached,
 * so the caller (src/index.ts) can stop the server with a clear error.
 */
export async function connectDB(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

/**
 * Closes the MongoDB connection (used on shutdown and after the seed script).
 */
export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
