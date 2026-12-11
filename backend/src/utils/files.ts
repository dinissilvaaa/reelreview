import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOADS_DIR } from '../middleware/upload';

/**
 * Deletes a poster file if (and only if) it was uploaded to this server.
 * External URLs (https://...) are ignored. Missing files are ignored too.
 */
export async function deleteLocalPoster(posterUrl?: string): Promise<void> {
  if (!posterUrl || !posterUrl.startsWith('/uploads/')) return;
  const fileName = path.basename(posterUrl); // basename() strips any "../" -> prevents path traversal attacks
  await fs.unlink(path.join(UPLOADS_DIR, fileName)).catch(() => undefined);
}

/**
 * Deletes a file that Multer just saved (used when the request fails
 * validation after the upload, so we do not keep orphan images).
 */
export async function removeUploadedFile(file?: Express.Multer.File): Promise<void> {
  if (!file) return;
  await fs.unlink(file.path).catch(() => undefined);
}
