import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { join } from 'path';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  assertAllowedImageMime,
  IMAGE_MIME_TO_EXT,
  MAX_IMAGE_BYTES,
  UPLOAD_SUBDIR,
} from './uploads.constants';

function uploadsDir(): string {
  return join(process.cwd(), UPLOAD_SUBDIR);
}

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_IMAGE_BYTES },
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = uploadsDir();
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          const ext = IMAGE_MIME_TO_EXT[file.mimetype] ?? '.jpg';
          cb(null, `${randomUUID()}${ext}`);
        },
      }),
      fileFilter: (_req, file, cb) => {
        try {
          assertAllowedImageMime(file.mimetype);
          cb(null, true);
        } catch (e) {
          cb(e as Error, false);
        }
      },
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File | undefined) {
    if (!file?.filename) {
      throw new BadRequestException('Archivo de imagen requerido');
    }
    return { url: `/${UPLOAD_SUBDIR}/${file.filename}` };
  }
}
