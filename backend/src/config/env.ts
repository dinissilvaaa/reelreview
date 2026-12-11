import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProduction = nodeEnv === 'production';

// Fallback secret used ONLY in development/tests so the app runs without extra setup
const DEV_JWT_SECRET = 'dev-only-insecure-secret-change-me';

// Basic security rule: never start a production server with the insecure fallback secret
if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable must be defined in production');
}

export const env = {
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/reelreview',
  jwtSecret: process.env.JWT_SECRET ?? DEV_JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clientUrls: (process.env.CLIENT_URL ?? 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean),
  trustProxy: process.env.TRUST_PROXY === 'true',
  seedOnStart: process.env.SEED_ON_START === 'true',
  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@reelreview.com',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin123!',
} as const;
