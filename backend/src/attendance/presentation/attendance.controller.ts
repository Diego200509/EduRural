import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { AttendanceService } from '../application/attendance.service';
import { CreateAttendanceDto } from '../dto/create-attendance.dto';
import { QueryAttendanceDto } from '../dto/query-attendance.dto';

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
}
