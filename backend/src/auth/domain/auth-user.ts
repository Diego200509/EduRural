import { UserRole } from '../../users/domain/user-role';

export interface AuthUser {
  userId: string;
  email: string;
  role: UserRole;
  /** Presente cuando role === teacher */
  teacherId?: string;
}
