import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateUserDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nomeUsuario!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  senha!: string;

  @IsOptional()
  @IsIn(['user', 'admin'])
  funcao?: 'user' | 'admin';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  cargo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descricaoCargo?: string;

  @IsOptional()
  @ValidateIf((_, v) => v != null)
  @IsInt()
  @Type(() => Number)
  perfilId?: number | null;

  @IsOptional()
  @IsBoolean()
  estaAtivo?: boolean;
}
