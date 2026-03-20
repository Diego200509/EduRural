import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateStudentDto } from '../dto/create-student.dto';
import { Student, StudentDocument } from '../infrastructure/student.schema';

@Injectable()
export class StudentsService {
  constructor(
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
  ) {}

  async create(dto: CreateStudentDto): Promise<StudentDocument> {
    const payload = this.normalizeDto(dto);
    try {
      const created = new this.studentModel(payload);
      return await created.save();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un estudiante con ese documento o código',
        );
      }
      throw new InternalServerErrorException('No se pudo registrar el estudiante');
    }
  }

  async findAll(): Promise<StudentDocument[]> {
    return this.studentModel.find().sort({ createdAt: -1 }).exec();
  }

  private normalizeDto(dto: CreateStudentDto): Partial<Student> {
    const emptyToUndefined = (v: string | undefined) => {
      const t = v?.trim();
      return t === '' ? undefined : t;
    };
    return {
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      documentId: emptyToUndefined(dto.documentId),
      grade: dto.grade.trim(),
      section: emptyToUndefined(dto.section),
      schoolName: dto.schoolName.trim(),
      guardianPhone: emptyToUndefined(dto.guardianPhone),
      community: emptyToUndefined(dto.community),
    };
  }

  private isDuplicateKeyError(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    );
  }
}
