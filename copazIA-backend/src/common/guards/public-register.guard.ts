import { Injectable, CanActivate, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PublicRegisterGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(): boolean {
    if (this.config.get<string>('ALLOW_PUBLIC_REGISTER') === 'true') {
      return true;
    }
    throw new ForbiddenException('Registo público desativado. Utilize um administrador para criar contas.');
  }
}
