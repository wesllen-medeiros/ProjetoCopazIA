import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { codigoComoTexto, paraNumero } from '../../../common/numeros';

export class CriarVendedoraDto {
  @Transform(({ value }) => codigoComoTexto(value))
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  codigoVendedor: string;

  @Transform(({ value }) => String(value ?? '').trim())
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  nome: string;

  @Transform(({ value }) => paraNumero(value, 4))
  @IsNumber()
  @Min(0)
  @Max(100)
  percentualComissao: number;

  @IsOptional()
  @IsBoolean()
  ativa?: boolean;
}

export class AtualizarVendedoraDto {
  @IsOptional()
  @Transform(({ value }) => codigoComoTexto(value))
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  codigoVendedor?: string;

  @IsOptional()
  @Transform(({ value }) => String(value ?? '').trim())
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  nome?: string;

  @IsOptional()
  @Transform(({ value }) => paraNumero(value, 4))
  @IsNumber()
  @Min(0)
  @Max(100)
  percentualComissao?: number;

  @IsOptional()
  @IsBoolean()
  ativa?: boolean;
}
