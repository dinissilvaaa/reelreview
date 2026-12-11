import { env } from '../config/env';
import { connectDB, disconnectDB } from '../config/db';
import { seedDatabase } from './seed';

async function main(): Promise<void> {
  const reset = process.argv.includes('--reset');
  await connectDB(env.mongoUri);
  await seedDatabase({ reset });
  await disconnectDB();
  console.log('Seed finished');
}

main().catch(async (error: unknown) => {
  console.error('Seed failed:', error);
  await disconnectDB();
  process.exit(1);
});
