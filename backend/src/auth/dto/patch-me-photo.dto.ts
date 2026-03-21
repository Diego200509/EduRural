import { IsString, MaxLength } from 'class-validator';

export class PatchMePhotoDto {
  /** Ruta `/uploads/…` o cadena vacía para quitar la foto. */
  @IsString()
  @MaxLength(500)
  photoUrl!: string;
}
