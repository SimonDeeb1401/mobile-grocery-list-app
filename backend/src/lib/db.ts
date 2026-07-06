import mongoose from 'mongoose';

/**
 * Establishes the single persistent MongoDB connection for the process.
 * Called once from server.ts at boot; API routes and socket handlers share
 * the same mongoose singleton (mongoose keeps its own connection pool).
 */
export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Copy backend/.env.example to backend/.env and fill in your MongoDB Atlas connection string.'
    );
  }

  mongoose.connection.on('error', (err) => {
    console.error('[mongodb] connection error:', err);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('[mongodb] disconnected — mongoose will retry automatically');
  });

  await mongoose.connect(uri);
  console.log('[mongodb] connected');
}
