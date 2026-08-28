import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PeriodoDto } from '../../../common/dto/periodo.dto';

export class ListarFaturamentoDto extends PeriodoDto {
  @IsOptional()
  @IsString()
  @MaxLength(32)
  codigoVendedor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  q?: string;
}
