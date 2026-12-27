import sharp from 'sharp';
import { HttpError } from './errors.js';

// Instagram's size for photos: 1080 pixels wide, and up to 1440 high (3:4)
const MAX_WIDTH = 1080;
const MAX_HEIGHT = 1440;
const QUALITY = 80;

// Turns an uploaded image into a JPEG of at most that size. Nothing is cropped,
// and small images are not enlarged. Hidden details in the file, such as where
// a photo was taken, are left out.
export async function resizeImage(buffer) {
  try {
    return await sharp(buffer)
      .autoOrient()
      .resize({ width: MAX_WIDTH, height: MAX_HEIGHT, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: 'white' }) // JPEG has no transparency
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toBuffer();
  } catch {
    throw new HttpError(415, 'This image file is damaged or too large to read');
  }
}
