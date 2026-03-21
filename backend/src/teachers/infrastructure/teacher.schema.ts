import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TeacherDocument = HydratedDocument<Teacher>;

@Schema({ timestamps: true, collection: 'teachers' })
export class Teacher {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  firstName!: string;

  @Prop({ required: true, trim: true })
  lastName!: string;

  /** Ruta pública /uploads/… opcional */
  @Prop({ trim: true })
  photoUrl?: string;
}

export const TeacherSchema = SchemaFactory.createForClass(Teacher);
