import { Global, Module } from '@nestjs/common';
import { RolesGuard } from './guards/roles.guard';
import { PublicRegisterGuard } from './guards/public-register.guard';
import { PermissionsGuard } from './guards/permissions.guard';

@Global()
@Module({
  providers: [RolesGuard, PublicRegisterGuard, PermissionsGuard],
  exports: [RolesGuard, PublicRegisterGuard, PermissionsGuard],
})
export class CommonModule {}
