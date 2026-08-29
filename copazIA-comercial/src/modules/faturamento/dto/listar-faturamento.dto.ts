import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ImportarFaturamentoDto } from './importar-faturamento.dto';

export class ListarFaturamentoDto extends ImportarFaturamentoDto {
  @IsOptional()
  @IsString()
  @MaxLength(32)
  codigoVendedor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  q?: string;
}
