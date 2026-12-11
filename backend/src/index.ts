import app from './app';
import { env } from './config/env';
import { connectDB, disconnectDB } from './config/db';
import { seedDatabase } from './seed/seed';

async function start(): Promise<void> {
  try {
    await connectDB(env.mongoUri);

    if (env.seedOnStart) await seedDatabase();

    const server = app.listen(env.port, () => {
      console.log(`API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    // Graceful shutdown: stop accepting requests, then close the DB connection
    const shutdown = (signal: string): void => {
      console.log(`\n${signal} received, shutting down...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start the server:', error);
    process.exit(1);
  }
}

void start();
