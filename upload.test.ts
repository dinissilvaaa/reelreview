import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import sharp from 'sharp';
import { afterEach, describe, expect, it } from 'vitest';
import app from '../src/app';
import { UPLOADS_DIR } from '../src/middleware/upload';
import { Movie } from '../src/models/Movie';
import { createUserWithToken, useTestDatabase } from './helpers';

useTestDatabase();

const existingFiles = new Set(fs.readdirSync(UPLOADS_DIR));
const newFiles = () => fs.readdirSync(UPLOADS_DIR).filter((name) => !existingFiles.has(name));

afterEach(() => {
  for (const name of newFiles()) fs.unlinkSync(path.join(UPLOADS_DIR, name));
});

function image(width = 200, height = 300) {
  return sharp({ create: { width, height, channels: 3, background: '#f59e0b' } });
}

async function upload(data: Buffer, contentType: string, fields: Record<string, string> = {}) {
  const { authHeader } = await createUserWithToken('admin');
  const req = request(app).post('/api/movies').set('Authorization', authHeader);
  const values = { title: 'Poster test', description: 'A movie with an uploaded poster.', director: 'Tester', releaseYear: '2024', genres: 'Drama', ...fields };
  for (const [name, value] of Object.entries(values)) req.field(name, value);
  return req.attach('poster', data, { filename: 'poster.png', contentType });
}

/** A rejected upload must not create the movie or leave a file on the disk. */
async function expectRejected(res: request.Response, message: RegExp): Promise<void> {
  expect(res.status).toBe(400);
  expect(res.body.message).toMatch(message);
  expect(await Movie.countDocuments()).toBe(0);
  expect(newFiles()).toEqual([]);
}

describe('poster upload', () => {
  it.each(['jpeg', 'png', 'webp', 'gif'] as const)('accepts a real %s image and serves it (201)', async (format) => {
    const res = await upload(await image().toFormat(format).toBuffer(), `image/${format}`);
    expect(res.status).toBe(201);
    expect(res.body.movie.posterUrl).toMatch(format === 'jpeg' ? /\.jpg$/ : new RegExp(`\\.${format}$`));
    const served = await request(app).get(res.body.movie.posterUrl);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toBe(`image/${format}`);
  });

  it('keeps the frames of an animated GIF', async () => {
    const frames = await Promise.all(['#ff0000', '#0000ff'].map((background) => sharp({ create: { width: 120, height: 120, channels: 3, background } }).png().toBuffer()));
    const res = await upload(await sharp(frames, { join: { animated: true } }).gif().toBuffer(), 'image/gif');
    expect(res.status).toBe(201);
    expect((await sharp(path.join(UPLOADS_DIR, newFiles()[0] ?? '')).metadata()).pages).toBe(2);
  });

  it('rejects a file that only claims to be an image', async () => {
    await expectRejected(await upload(Buffer.from('<script>alert(1)</script>'), 'image/png'), /not a real/);
  });

  it('rejects an SVG sent as PNG', async () => {
    await expectRejected(await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"/>'), 'image/png'), /not a real/);
  });

  it('rejects an image whose content is different from the declared type', async () => {
    await expectRejected(await upload(await image().jpeg().toBuffer(), 'image/png'), /does not match/);
  });

  it('rejects a file with a valid signature but no valid image after it', async () => {
    const png = await image().png().toBuffer();
    await expectRejected(await upload(Buffer.concat([png.subarray(0, 8), Buffer.from('not really an image')]), 'image/png'), /damaged/);
  });

  it('rejects a truncated image', async () => {
    const noise = sharp({ create: { width: 300, height: 300, channels: 3, background: '#000', noise: { type: 'gaussian', mean: 128, sigma: 40 } } });
    const jpeg = await noise.jpeg().toBuffer();
    await expectRejected(await upload(jpeg.subarray(0, Math.floor(jpeg.length / 2)), 'image/jpeg'), /damaged/);
  });

  it('removes data hidden after the image and the metadata', async () => {
    const jpeg = await image().withExif({ IFD0: { Copyright: 'secret-metadata' } }).jpeg().toBuffer();
    expect(jpeg.includes('secret-metadata')).toBe(true);
    const res = await upload(Buffer.concat([jpeg, Buffer.from('<?php hidden-payload ?>')]), 'image/jpeg');
    expect(res.status).toBe(201);
    const saved = fs.readFileSync(path.join(UPLOADS_DIR, newFiles()[0] ?? ''));
    expect(saved.includes('hidden-payload')).toBe(false);
    expect(saved.includes('secret-metadata')).toBe(false);
  });

  it('rejects images that are too small, too wide or have too many pixels', async () => {
    await expectRejected(await upload(await image(50, 50).png().toBuffer(), 'image/png'), /between 100 and 5000/);
    await expectRejected(await upload(await image(5001, 100).png().toBuffer(), 'image/png'), /between 100 and 5000/);
    await expectRejected(await upload(await image(6000, 6000).png().toBuffer(), 'image/png'), /too large/);
  });

  it('rejects files over 2 MB, other file types and oversized form fields', async () => {
    await expectRejected(await upload(Buffer.alloc(2 * 1024 * 1024 + 1), 'image/png'), /2 MB or smaller/);
    await expectRejected(await upload(Buffer.from('%PDF-1.7'), 'application/pdf'), /must be a JPG/);
    await expectRejected(await upload(await image().png().toBuffer(), 'image/png', { description: 'x'.repeat(11 * 1024) }), /Field value too long/);
  });

  it('does not keep the image when the movie data is invalid', async () => {
    await expectRejected(await upload(await image().png().toBuffer(), 'image/png', { title: ' ' }), /Validation failed/);
  });
});
