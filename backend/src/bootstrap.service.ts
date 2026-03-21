import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { UsersService } from './users/application/users.service';
import { UserRole } from './users/domain/user-role';

@Injectable()
export class BootstrapService implements OnModuleInit {
  private readonly logger = new Logger(BootstrapService.name);

  constructor(private readonly usersService: UsersService) {}

  async onModuleInit(): Promise<void> {
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim();
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!email || !password) return;

    const existing = await this.usersService.findByEmail(email);
    if (existing) return;

    await this.usersService.createUser({
      email,
      password,
      role: UserRole.ADMIN,
      firstName: 'Administrador',
      lastName: 'Sistema',
    });
    this.logger.log(`Usuario administrador inicial creado (${email})`);
  }
}
