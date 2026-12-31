import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { User } from '../src/models/User';
import { Movie } from '../src/models/Movie';
import { generateToken } from '../src/utils/token';
import type { UserRole } from '../src/constants/roles';

let mongoServer: MongoMemoryServer | undefined;

/**
 * Call once at the top of a test file:
 *  - before all tests: start MongoDB in memory and connect
 *  - after each test:  empty every collection (tests stay independent)
 *  - after all tests:  disconnect and stop the server
 */
export function useTestDatabase(): void {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
  });

  afterEach(async () => {
    const collections = Object.values(mongoose.connection.collections);
    await Promise.all(collections.map((collection) => collection.deleteMany({})));
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer?.stop();
  });
}

let userCounter = 0;

/**
 * Creates a user directly in the database and returns it with a valid token.
 */
export async function createUserWithToken(role: UserRole = 'user') {
  userCounter += 1;
  const user = await User.create({
    _id: new mongoose.Types.ObjectId(`abcdef${new mongoose.Types.ObjectId().toString().slice(6)}`), // Always has letters, needed by the upper case tests
    username: `tester${userCounter}`,
    email: `tester${userCounter}@example.com`,
    password: 'Password123',
    role,
  });
  const token = generateToken({ id: user._id.toString() });
  return { user, token, authHeader: `Bearer ${token}` };
}

/**
 * Creates a valid movie directly in the database (overrides change any field).
 */
export async function createTestMovie(overrides: Record<string, unknown> = {}) {
  return Movie.create({
    title: 'Test Movie',
    description: 'A movie created by the automated tests.',
    director: 'Test Director',
    releaseYear: 2020,
    durationMinutes: 100,
    genres: ['Drama'],
    ...overrides,
  });
}
