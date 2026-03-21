import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AttendanceStatus } from '../domain/attendance-status';
import { CreateAttendanceDto } from '../dto/create-attendance.dto';
import { QueryAttendanceDto } from '../dto/query-attendance.dto';
import { UpdateAttendanceDto } from '../dto/update-attendance.dto';
import {
  Attendance,
  AttendanceDocument,
} from '../infrastructure/attendance.schema';
import { Student, StudentDocument } from '../../students/infrastructure/student.schema';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(Attendance.name)
    private readonly attendanceModel: Model<AttendanceDocument>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
  ) {}

  async create(dto: CreateAttendanceDto): Promise<AttendanceDocument> {
    const student = await this.studentModel.findById(dto.studentId).exec();
    if (!student) {
      throw new NotFoundException('No se encontró el estudiante indicado');
    }

    const day = parseDayUtc(dto.date);
    try {
      const doc = new this.attendanceModel({
        studentId: new Types.ObjectId(dto.studentId),
        date: day,
        status: dto.status as AttendanceStatus,
      });
      return await doc.save();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un registro de asistencia para ese estudiante en la fecha indicada',
        );
      }
      throw new InternalServerErrorException(
        'No se pudo guardar el registro de asistencia',
      );
    }
  }

  async findAll(query: QueryAttendanceDto): Promise<AttendanceDocument[]> {
    const filter: Record<string, unknown> = {};
    if (query.studentId) {
      filter.studentId = new Types.ObjectId(query.studentId);
    }
    if (query.date) {
      filter.date = parseDayUtc(query.date);
    }
    return this.attendanceModel
      .find(filter)
      .populate('studentId', 'firstName lastName grade section schoolName')
      .sort({ date: -1, createdAt: -1 })
      .exec();
  }

  async findOne(id: string): Promise<AttendanceDocument | null> {
    return this.attendanceModel
      .findById(id)
      .populate('studentId', 'firstName lastName grade section schoolName')
      .exec();
  }

  async update(
    id: string,
    dto: UpdateAttendanceDto,
  ): Promise<AttendanceDocument | null> {
    const doc = await this.attendanceModel.findById(id).exec();
    if (!doc) return null;
    const student = await this.studentModel.findById(dto.studentId).exec();
    if (!student) {
      throw new NotFoundException('No se encontró el estudiante indicado');
    }
    const day = parseDayUtc(dto.date);
    try {
      return await this.attendanceModel
        .findByIdAndUpdate(
          id,
          {
            studentId: new Types.ObjectId(dto.studentId),
            date: day,
            status: dto.status as AttendanceStatus,
          },
          { returnDocument: 'after' },
        )
        .populate('studentId', 'firstName lastName grade section schoolName')
        .exec();
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException(
          'Ya existe un registro de asistencia para ese estudiante en la fecha indicada',
        );
      }
      throw new InternalServerErrorException(
        'No se pudo actualizar el registro de asistencia',
      );
    }
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.attendanceModel.findByIdAndDelete(id).exec();
    return !!result;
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

/** Interpreta YYYY-MM-DD como medianoche UTC (día calendario estable). */
function parseDayUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) {
    throw new Error('Fecha inválida');
  }
  return new Date(Date.UTC(y, m - 1, d));
}
