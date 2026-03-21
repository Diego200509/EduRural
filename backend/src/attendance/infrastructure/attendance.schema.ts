import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AttendanceStatus } from '../domain/attendance-status';

export type AttendanceDocument = HydratedDocument<Attendance>;

@Schema({ timestamps: true, collection: 'attendance' })
export class Attendance {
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
}

export const AttendanceSchema = SchemaFactory.createForClass(Attendance);

AttendanceSchema.index({ studentId: 1, date: 1 }, { unique: true });
