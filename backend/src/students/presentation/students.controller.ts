import { Body, Controller, Get, Post } from '@nestjs/common';
import { CreateStudentDto } from '../dto/create-student.dto';
import { StudentsService } from '../application/students.service';

@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post()
  create(@Body() dto: CreateStudentDto) {
    return this.studentsService.create(dto);
  }

  @Get()
  findAll() {
    return this.studentsService.findAll();
  }
}
