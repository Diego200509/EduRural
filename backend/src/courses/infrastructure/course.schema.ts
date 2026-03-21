import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { SchoolInstitution } from '../domain/school-institution.enum';

export type CourseDocument = HydratedDocument<Course>;

const defaultWeekly = () => ({
  mon: [] as { start: string; end: string }[],
  tue: [],
  wed: [],
  thu: [],
  fri: [],
});

@Schema({ timestamps: true, collection: 'courses' })
export class Course {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, trim: true })
  grade!: string;

  @Prop({ required: true, trim: true })
  section!: string;

  @Prop({
    type: String,
    enum: Object.values(SchoolInstitution),
    required: true,
  })
  institution!: SchoolInstitution;

  /** Lunes a viernes: franjas { start, end } en formato HH:mm (24h). */
  @Prop({
    type: {
      mon: { type: [{ start: String, end: String, _id: false }], default: [] },
      tue: { type: [{ start: String, end: String, _id: false }], default: [] },
      wed: { type: [{ start: String, end: String, _id: false }], default: [] },
      thu: { type: [{ start: String, end: String, _id: false }], default: [] },
      fri: { type: [{ start: String, end: String, _id: false }], default: [] },
    },
    default: defaultWeekly,
  })
  weeklySchedule!: {
    mon: { start: string; end: string }[];
    tue: { start: string; end: string }[];
    wed: { start: string; end: string }[];
    thu: { start: string; end: string }[];
    fri: { start: string; end: string }[];
  };

  @Prop({
    type: [{ type: Types.ObjectId, ref: 'Teacher' }],
    default: [],
  })
  teacherIds!: Types.ObjectId[];

  @Prop({
    type: [{ type: Types.ObjectId, ref: 'Student' }],
    default: [],
  })
  studentIds!: Types.ObjectId[];

  /** Imagen representativa del curso (ruta /uploads/…). */
  @Prop({ trim: true })
  coverImageUrl?: string;
}

export const CourseSchema = SchemaFactory.createForClass(Course);
