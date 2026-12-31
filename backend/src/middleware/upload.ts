import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { HttpError } from '../utils/HttpError';
import { processPoster } from '../utils/posterImage';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
export const MAX_POSTER_SIZE_BYTES = 2 * 1024 * 1024;

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Quick first check. The MIME type is chosen by the client, so savePoster checks the real content later
const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new HttpError(400, 'Poster must be a JPG, PNG, WEBP or GIF image'));
  }
};

const receivePoster = multer({
  storage: multer.memoryStorage(), // Nothing is written to disk before the content is verified
  fileFilter,
  limits: {
    fileSize: MAX_POSTER_SIZE_BYTES,
    files: 1,
    fields: 20,
    fieldNameSize: 100,
    fieldSize: 10 * 1024, // Enough for the longest field, the 2000-character description
  },
}).single('poster');

/**
 * Verifies the image and saves the clean copy. The file name and extension
 * come from the server and the detected format, never from the user.
 */
async function savePoster(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.file) {
      const poster = await processPoster(req.file.buffer, req.file.mimetype);
      const filename = `poster-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${poster.extension}`;
      const filePath = path.join(UPLOADS_DIR, filename);
      await fs.promises.writeFile(filePath, poster.data, { flag: 'wx' });
      req.file.filename = filename; // Used by movieController
      req.file.path = filePath; // Used by removeUploadedFile
    }
    next();
  } catch (error) {
    next(error);
  }
}

export const uploadPoster = [receivePoster, savePoster];
