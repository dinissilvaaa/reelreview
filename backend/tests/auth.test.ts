import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';
import { createUserWithToken, useTestDatabase } from './helpers';

useTestDatabase();

const validUser = { username: 'moviefan', email: 'fan@example.com', password: 'Password123' };

describe('POST /api/auth/register', () => {
  it('creates an account and returns a token (201)', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ username: 'moviefan', email: 'fan@example.com', role: 'user' });
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects a duplicate email (409)', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send({ ...validUser, username: 'other' });
    expect(res.status).toBe(409);
  });

  it('rejects invalid input with a list of errors (400)', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'a', email: 'bad', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('rejects malformed JSON (400)', async () => {
    const res = await request(app).post('/api/auth/register').set('Content-Type', 'application/json').send('{"oops":');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with the right password (200)', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/login').send({ email: 'FAN@example.com', password: 'Password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('rejects a wrong password (401)', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/login').send({ email: validUser.email, password: 'WrongPass1' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });
});

describe('GET /api/auth/me', () => {
  it('requires a token (401)', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects a fake token (401)', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.real.token');
    expect(res.status).toBe(401);
  });

  it('returns the current user (200)', async () => {
    const { authHeader, user } = await createUserWithToken();
    const res = await request(app).get('/api/auth/me').set('Authorization', authHeader);
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user._id.toString());
  });
});
