import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CoursesService } from '../../courses/application/courses.service';
import { UserRole } from '../../users/domain/user-role';
import { UsersService } from '../../users/application/users.service';
import { CreateTeacherDto } from '../dto/create-teacher.dto';
import { UpdateTeacherDto } from '../dto/update-teacher.dto';
import { Teacher, TeacherDocument } from '../infrastructure/teacher.schema';

@Injectable()
export class TeachersService {
  constructor(
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<TeacherDocument>,
    private readonly usersService: UsersService,
    private readonly coursesService: CoursesService,
  ) {}

  async create(dto: CreateTeacherDto): Promise<TeacherDocument> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Ya existe un usuario con ese correo');
    }
    const user = await this.usersService.createUser({
      email: dto.email,
      password: dto.password,
      role: UserRole.TEACHER,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });
    const teacher = new this.teacherModel({
      userId: user._id,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      photoUrl: dto.photoUrl?.trim() || undefined,
    });
    return teacher.save();
  }

  async findAll(): Promise<TeacherDocument[]> {
    return this.teacherModel
      .find()
      .populate('userId', 'email role firstName lastName')
      .sort({ lastName: 1, firstName: 1 })
      .exec();
  }

  async findByUserId(userId: string): Promise<TeacherDocument | null> {
    return this.teacherModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();
  }

  async findById(teacherId: string): Promise<TeacherDocument | null> {
    return this.teacherModel.findById(teacherId).exec();
  }

  async requireByUserId(userId: string): Promise<TeacherDocument> {
    const t = await this.findByUserId(userId);
    if (!t) throw new NotFoundException('Perfil de docente no encontrado');
    return t;
  }

  async findOne(id: string): Promise<TeacherDocument> {
    const doc = await this.teacherModel
      .findById(id)
      .populate('userId', 'email role firstName lastName')
      .exec();
    if (!doc) {
      throw new NotFoundException('Profesor no encontrado');
    }
    return doc;
  }

  async update(
    id: string,
    dto: UpdateTeacherDto,
  ): Promise<TeacherDocument> {
    const teacher = await this.teacherModel.findById(id).exec();
    if (!teacher) {
      throw new NotFoundException('Profesor no encontrado');
    }
    const userId = String(teacher.userId);
    await this.usersService.updateUser(userId, {
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      password: dto.password,
    });
    teacher.firstName = dto.firstName.trim();
    teacher.lastName = dto.lastName.trim();
    if (dto.photoUrl !== undefined) {
      teacher.photoUrl = dto.photoUrl.trim();
    }
    await teacher.save();
    const populated = await this.teacherModel
      .findById(teacher._id)
      .populate('userId', 'email role firstName lastName')
      .exec();
    if (!populated) {
      throw new NotFoundException('Profesor no encontrado');
    }
    return populated;
  }

  async remove(id: string): Promise<void> {
    const teacher = await this.teacherModel.findById(id).exec();
    if (!teacher) {
      throw new NotFoundException('Profesor no encontrado');
    }
    const userId = String(teacher.userId);
    await this.coursesService.removeTeacherFromAllCourses(id);
    await this.teacherModel.findByIdAndDelete(id).exec();
    const deleted = await this.usersService.deleteUser(userId);
    if (!deleted) {
      throw new NotFoundException('Usuario no encontrado');
    }
  }
}
