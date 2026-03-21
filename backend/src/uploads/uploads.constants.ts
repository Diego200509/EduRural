import { BadRequestException } from '@nestjs/common';

export const UPLOAD_SUBDIR = 'uploads';

export const IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export const ALLOWED_IMAGE_MIMES = new Set(Object.keys(IMAGE_MIME_TO_EXT));

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function assertAllowedImageMime(mimetype: string): void {
  if (!ALLOWED_IMAGE_MIMES.has(mimetype)) {
    throw new BadRequestException(
      'Solo se permiten imágenes JPEG, PNG, WebP o GIF',
    );
  }
}
