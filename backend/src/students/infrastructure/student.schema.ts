import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type StudentDocument = HydratedDocument<Student>;

@Schema({ timestamps: true, collection: 'students' })
export class Student {
  @Prop({ required: true, trim: true })
  firstName!: string;

  @Prop({ required: true, trim: true })
  lastName!: string;

  @Prop({ required: true, trim: true, unique: true })
  documentId!: string;

  /** Campos opcionales (p. ej. legado o notas); la matrícula vive en Course.studentIds */
  @Prop({ trim: true, default: '' })
  grade!: string;

  @Prop({ trim: true, default: '' })
  section!: string;

  @Prop({ trim: true, default: '' })
  schoolName!: string;

  @Prop({ trim: true })
  guardianPhone?: string;

  @Prop({ trim: true })
  community?: string;

  /** Ruta pública /uploads/… opcional */
  @Prop({ trim: true })
  photoUrl?: string;
}

export const StudentSchema = SchemaFactory.createForClass(Student);
