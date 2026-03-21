import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoursesModule } from '../courses/courses.module';
import { UsersModule } from '../users/users.module';
import { TeachersService } from './application/teachers.service';
import { Teacher, TeacherSchema } from './infrastructure/teacher.schema';
import { TeachersController } from './presentation/teachers.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Teacher.name, schema: TeacherSchema }]),
    UsersModule,
    CoursesModule,
  ],
  controllers: [TeachersController],
  providers: [TeachersService],
  exports: [TeachersService],
})
export class TeachersModule {}
