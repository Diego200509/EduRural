import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import type { AuthUser } from '../../auth/domain/auth-user';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { UserRole } from '../../users/domain/user-role';
import { CoursesService } from '../application/courses.service';
import { AssignStudentsDto } from '../dto/assign-students.dto';
import { AssignTeachersDto } from '../dto/assign-teachers.dto';
import { CreateCourseDto } from '../dto/create-course.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';

@Controller('courses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateCourseDto) {
    return this.coursesService.create(dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    if (user.role === UserRole.ADMIN) {
      return this.coursesService.findAll();
    }
    if (!user.teacherId) return [];
    return this.coursesService.findForTeacher(user.teacherId);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateCourseDto) {
    return this.coursesService.update(id, dto);
  }

  @Get(':id')
  async getOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const course = await this.coursesService.requireById(id);
    if (user.role === UserRole.TEACHER && user.teacherId) {
      const ok = await this.coursesService.teacherTeachesCourse(
        user.teacherId,
        id,
      );
      if (!ok) throw new NotFoundException('Curso no encontrado');
    }
    return course;
  }

  @Patch(':id/teachers')
  @Roles(UserRole.ADMIN)
  assignTeachers(
    @Param('id') id: string,
    @Body() dto: AssignTeachersDto,
  ) {
    return this.coursesService.assignTeachers(id, dto);
  }

  @Patch(':id/students')
  @Roles(UserRole.ADMIN)
  assignStudents(
    @Param('id') id: string,
    @Body() dto: AssignStudentsDto,
  ) {
    return this.coursesService.assignStudents(id, dto);
  }
}
