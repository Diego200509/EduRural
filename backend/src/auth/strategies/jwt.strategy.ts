import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { TeachersService } from '../../teachers/application/teachers.service';
import { UserRole } from '../../users/domain/user-role';
import { UsersService } from '../../users/application/users.service';
import { AuthUser } from '../domain/auth-user';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly usersService: UsersService,
    private readonly teachersService: TeachersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET', 'cambiar-en-produccion-edurural'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.usersService.findById(payload.sub);
    if (!user) throw new UnauthorizedException();

    const base: AuthUser = {
      userId: String(user._id),
      email: user.email,
      role: user.role,
    };

    if (user.role === UserRole.TEACHER) {
      const teacher = await this.teachersService.findByUserId(String(user._id));
      if (teacher) base.teacherId = String(teacher._id);
    }

    return base;
  }
}
