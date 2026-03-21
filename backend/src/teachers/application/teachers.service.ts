import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserRole } from '../../users/domain/user-role';
import { UsersService } from '../../users/application/users.service';
import { CreateTeacherDto } from '../dto/create-teacher.dto';
import { Teacher, TeacherDocument } from '../infrastructure/teacher.schema';

@Injectable()
export class TeachersService {
  constructor(
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<TeacherDocument>,
    private readonly usersService: UsersService,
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
}
