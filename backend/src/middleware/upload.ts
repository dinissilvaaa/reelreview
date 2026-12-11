import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { HttpError } from '../utils/HttpError';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
export const MAX_POSTER_SIZE_BYTES = 2 * 1024 * 1024;

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const extension = ALLOWED_MIME_TYPES[file.mimetype] ?? ''; // Extension based on the real type, not the user's file name
    cb(null, `poster-${unique}${extension}`);
  },
});

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (Object.hasOwn(ALLOWED_MIME_TYPES, file.mimetype)) {
    cb(null, true);
  } else {
    cb(new HttpError(400, 'Poster must be a JPG, PNG, WEBP or GIF image'));
  }
};

export const uploadPoster = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_POSTER_SIZE_BYTES, files: 1 },
}).single('poster');
