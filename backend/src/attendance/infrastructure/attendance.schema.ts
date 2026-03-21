import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AttendanceStatus } from '../domain/attendance-status';

export type AttendanceDocument = HydratedDocument<Attendance>;

@Schema({ timestamps: true, collection: 'attendance' })
export class Attendance {
  @Prop({ type: Types.ObjectId, ref: 'Course' })
  courseId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student', required: true })
  studentId!: Types.ObjectId;

  /** Día calendario almacenado en UTC medianoche */
  @Prop({ type: Date, required: true })
  date!: Date;

  @Prop({
    type: String,
    enum: Object.values(AttendanceStatus),
    required: true,
  })
  status!: AttendanceStatus;

  /** Hora de inicio de la franja (HH:mm), si aplica */
  @Prop({ trim: true })
  slotStart?: string;
}

export const AttendanceSchema = SchemaFactory.createForClass(Attendance);

AttendanceSchema.index(
  { studentId: 1, courseId: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: {
      courseId: { $exists: true, $type: 'objectId' },
    },
  },
);

/** Legado: un registro por estudiante y día si no hay curso. $exists:false no está permitido en índices parciales de MongoDB. */
AttendanceSchema.index(
  { studentId: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: { courseId: { $eq: null } },
  },
);
