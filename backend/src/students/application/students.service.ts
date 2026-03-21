import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateStudentDto } from '../dto/create-student.dto';
import { UpdateStudentDto } from '../dto/update-student.dto';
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
          'Ya existe un estudiante con esa cédula o código',
        );
      }
      throw new InternalServerErrorException('No se pudo registrar el estudiante');
    }
  }

  async findAll(): Promise<StudentDocument[]> {
    return this.studentModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<StudentDocument | null> {
    return this.studentModel.findById(id).exec();
  }

  async update(
    id: string,
    dto: UpdateStudentDto,
  ): Promise<StudentDocument | null> {
    const student = await this.studentModel.findById(id).exec();
    if (!student) return null;
    const payload = this.normalizeUpdateDto(dto);
    try {
      return await this.studentModel
        .findByIdAndUpdate(id, payload, { returnDocument: 'after' })
        .exec();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un estudiante con esa cédula o código',
        );
      }
      throw new InternalServerErrorException(
        'No se pudo actualizar el estudiante',
      );
    }
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.studentModel.findByIdAndDelete(id).exec();
    return !!result;
  }

  private normalizeDto(dto: CreateStudentDto): Partial<Student> {
    return this.normalizeUpdateDto(dto);
  }

  private normalizeUpdateDto(
    dto: CreateStudentDto | UpdateStudentDto,
  ): Partial<Student> {
    const emptyToUndefined = (v: string | undefined) => {
      const t = v?.trim();
      return t === '' ? undefined : t;
    };
    return {
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      documentId: dto.documentId.trim(),
      grade: dto.grade.trim(),
      section: dto.section.trim(),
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
