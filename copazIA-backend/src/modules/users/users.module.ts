import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UsersRepository } from './users.repository';
import { UsersController } from './users.controller';
import { PerfisModule } from '../perfis/perfis.module';
import { UsuariosStorageService } from './storage/usuarios-storage.service';
import { UsuariosStorageController } from './storage/usuarios-storage.controller';
import { UserMapper } from './mappers/user.mapper';

@Module({
  imports: [TypeOrmModule.forFeature([User]), PerfisModule],
  controllers: [UsersController, UsuariosStorageController],
  providers: [UsersService, UsersRepository, UsuariosStorageService, UserMapper],
  exports: [UsersService, UsersRepository, UsuariosStorageService],
})
export class UsersModule {}
