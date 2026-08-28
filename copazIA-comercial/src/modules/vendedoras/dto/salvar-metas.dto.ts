import { Type } from 'class-transformer';
import { IsArray, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
import { PeriodoDto } from '../../../common/dto/periodo.dto';

export class ItemMetaDto {
  @IsNumber()
  vendedoraId: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  metaCaixas?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  metaReais?: number;
}

export class SalvarMetasDto extends PeriodoDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemMetaDto)
  itens: ItemMetaDto[];
}
