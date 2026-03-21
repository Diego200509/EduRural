import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import type { AuthUser } from '../../auth/domain/auth-user';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { UserRole } from '../../users/domain/user-role';
import { AlertsService } from '../application/alerts.service';

@Controller('alerts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  /**
   * Estudiantes con riesgo de deserción (heurísticas).
   * Admin: todos. Docente: solo estudiantes de sus cursos.
   * @param minRisk low | medium | high — solo devuelve ese nivel o superior (default: low).
   */
  @Get('at-risk')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  atRisk(
    @CurrentUser() user: AuthUser,
    @Query('minRisk') minRisk?: string,
  ) {
    return this.alertsService.findAtRisk(user, minRisk);
  }
}
