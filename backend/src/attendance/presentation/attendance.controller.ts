import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AttendanceService } from '../application/attendance.service';
import { CreateAttendanceDto } from '../dto/create-attendance.dto';
import { QueryAttendanceDto } from '../dto/query-attendance.dto';
import { UpdateAttendanceDto } from '../dto/update-attendance.dto';

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  create(@Body() dto: CreateAttendanceDto) {
    return this.attendanceService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryAttendanceDto) {
    return this.attendanceService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const record = await this.attendanceService.findOne(id);
    if (!record) throw new NotFoundException('Registro no encontrado');
    return record;
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateAttendanceDto) {
    const updated = await this.attendanceService.update(id, dto);
    if (!updated) throw new NotFoundException('Registro no encontrado');
    return updated;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    const deleted = await this.attendanceService.remove(id);
    if (!deleted) throw new NotFoundException('Registro no encontrado');
  }
}
