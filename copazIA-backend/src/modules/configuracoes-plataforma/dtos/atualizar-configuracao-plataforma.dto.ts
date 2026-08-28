import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AtualizarConfiguracaoPlataformaDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  smtpHost?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  smtpPorta?: number;

  @IsOptional()
  @IsBoolean()
  smtpSeguro?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(254)
  smtpUsuario?: string;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  smtpSenha?: string;

  @IsOptional()
  @ValidateIf((_, v) => v != null && String(v).trim().length > 0)
  @IsEmail()
  @MaxLength(254)
  emailRemetente?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nomeRemetente?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  urlBaseFrontend?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(1440)
  validadeMinutos?: number;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  assuntoEmail?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50000)
  corpoHtmlEmail?: string;

  @IsOptional()
  @IsBoolean()
  recuperacaoAtiva?: boolean;
}
