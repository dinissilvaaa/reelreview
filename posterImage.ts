import sharp from 'sharp';
import { HttpError } from './HttpError';

export const MIN_POSTER_SIDE = 100;
export const MAX_POSTER_SIDE = 5000;
const MAX_POSTER_PIXELS = 25_000_000; // Total of all frames, stops small files that expand into huge images

type PosterFormat = 'jpeg' | 'png' | 'webp' | 'gif';

const EXTENSIONS: Record<PosterFormat, string> = { jpeg: '.jpg', png: '.png', webp: '.webp', gif: '.gif' };

/** Finds the real format in the first bytes of the file (its signature). */
export function detectFormat(data: Buffer): PosterFormat | undefined {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpeg';
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (['GIF87a', 'GIF89a'].includes(data.toString('latin1', 0, 6))) return 'gif';
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return undefined;
}

/**
 * Verifies the content of an uploaded poster and returns a clean copy of it.
 *  1. The signature must be JPG, PNG, WEBP or GIF and match the declared MIME type.
 *  2. The width and height must be within the limits.
 *  3. The image is fully decoded and encoded again. A damaged or fake image fails here,
 *     and anything hidden in the file (scripts, extra data, GPS metadata) is not copied.
 */
export async function processPoster(data: Buffer, mimeType: string): Promise<{ data: Buffer; extension: string }> {
  const format = detectFormat(data);
  if (!format) throw new HttpError(400, 'The file is not a real JPG, PNG, WEBP or GIF image');
  if (mimeType !== `image/${format}`) throw new HttpError(400, 'The content of the image does not match its file type');

  const options = { animated: true, failOn: 'error', limitInputPixels: MAX_POSTER_PIXELS } as const;

  let width: number;
  let height: number;
  try {
    const metadata = await sharp(data, options).metadata();
    width = metadata.width;
    height = metadata.pageHeight ?? metadata.height; // Animated images: height of one frame
  } catch {
    throw new HttpError(400, 'The image is damaged or too large');
  }

  if (Math.min(width, height) < MIN_POSTER_SIDE || Math.max(width, height) > MAX_POSTER_SIDE) {
    throw new HttpError(400, `Poster width and height must be between ${MIN_POSTER_SIDE} and ${MAX_POSTER_SIDE} pixels`);
  }

  try {
    const image = sharp(data, options).autoOrient(); // Keeps phone photos upright after the metadata is removed
    const quality = format === 'jpeg' || format === 'webp' ? { quality: 90 } : {};
    return { data: await image.toFormat(format, quality).toBuffer(), extension: EXTENSIONS[format] };
  } catch {
    throw new HttpError(400, 'The image is damaged or too large');
  }
}
