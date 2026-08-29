import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNumber, Max, Min, ValidateNested } from 'class-validator';

export class AnoMetaFaturamentoDto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  ano: number;
}

export class ItemMetaFaturamentoMensalDto {
  @IsInt()
  @Min(1)
  @Max(12)
  mes: number;

  @IsNumber()
  @Min(0)
  metaReais: number;
}

export class SalvarMetasFaturamentoMensaisDto {
  @IsInt()
  @Min(2000)
  @Max(2100)
  ano: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemMetaFaturamentoMensalDto)
  itens: ItemMetaFaturamentoMensalDto[];
}
