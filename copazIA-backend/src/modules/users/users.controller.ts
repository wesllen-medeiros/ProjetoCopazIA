import {
  Controller,
  Get,
  Param,
  UseGuards,
  Request,
  Post,
  Put,
  Delete,
  Body,
  ParseIntPipe,
  ForbiddenException,
  NotFoundException,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import type { JwtUser } from '../../common/types/jwt-user';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usuariosServico: UsersService) {}

  @Get()
  @Roles('admin')
  @RequireRecursos('admin-users')
  obterTodos() {
    return this.usuariosServico.obterTodos();
  }

  @Get('profile')
  obterPerfil(@Request() req: { user: JwtUser }) {
    return this.usuariosServico.buscarPorIdResposta(req.user.id);
  }

  @Get(':id')
  async buscarPorId(@Param('id', ParseIntPipe) id: number, @Request() req: { user: JwtUser }) {
    if (req.user.funcao !== 'admin' && req.user.id !== id) {
      throw new ForbiddenException();
    }
    const usuario = await this.usuariosServico.buscarPorIdResposta(id);
    if (!usuario) {
      throw new NotFoundException('Utilizador não encontrado.');
    }
    return usuario;
  }

  @Post()
  @Roles('admin')
  @RequireRecursos('admin-users')
  criar(@Body() dados: CreateUserDto) {
    return this.usuariosServico.criar({
      nomeUsuario: dados.nomeUsuario,
      email: dados.email,
      senha: dados.senha,
      funcao: dados.funcao,
      cargo: dados.cargo,
      descricaoCargo: dados.descricaoCargo,
      perfilId: dados.perfilId,
      estaAtivo: dados.estaAtivo ?? true,
    });
  }

  @Put(':id')
  atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dados: UpdateUserDto,
    @Request() req: { user: JwtUser },
  ) {
    return this.usuariosServico.atualizarComPolitica(req.user, id, dados);
  }

  @Post(':id/foto')
  @UseInterceptors(
    FileInterceptor('foto', {
      storage: memoryStorage(),
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  uploadFoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() arquivo: { buffer: Buffer; mimetype: string; originalname: string } | undefined,
    @Request() req: { user: JwtUser },
  ) {
    if (!arquivo?.buffer?.length) {
      throw new BadRequestException('Arquivo de foto é obrigatório');
    }
    return this.usuariosServico.uploadFotoComPolitica(req.user, id, {
      buffer: arquivo.buffer,
      mimetype: arquivo.mimetype,
      originalname: arquivo.originalname,
    });
  }

  @Delete(':id/foto')
  removerFoto(@Param('id', ParseIntPipe) id: number, @Request() req: { user: JwtUser }) {
    return this.usuariosServico.removerFotoComPolitica(req.user, id);
  }

  @Delete(':id')
  @Roles('admin')
  @RequireRecursos('admin-users')
  excluir(@Param('id', ParseIntPipe) id: number) {
    return this.usuariosServico.excluir(id);
  }
}
