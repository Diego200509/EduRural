import { IsNotEmpty, Matches } from 'class-validator';

export class SummaryQueryDto {
  @IsNotEmpty({ message: 'dateFrom es obligatorio' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateFrom debe ser YYYY-MM-DD',
  })
  dateFrom!: string;

  @IsNotEmpty({ message: 'dateTo es obligatorio' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateTo debe ser YYYY-MM-DD',
  })
  dateTo!: string;
}
