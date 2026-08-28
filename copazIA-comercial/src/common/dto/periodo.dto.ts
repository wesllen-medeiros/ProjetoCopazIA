import { Transform } from 'class-transformer';
import { IsIn, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { TIPOS_PERIODO, type TipoPeriodo } from '../periodo';

function paraInteiro(valor: unknown): number | undefined {
  if (valor === '' || valor == null) return undefined;
  const n = Number(valor);
  return Number.isFinite(n) ? n : undefined;
}

export class PeriodoDto {
  @IsIn(TIPOS_PERIODO)
  tipoPeriodo: TipoPeriodo;

  @Transform(({ value }) => paraInteiro(value))
  @IsInt()
  @Min(2000)
  @Max(2100)
  ano: number;

  @Transform(({ value }) => paraInteiro(value) ?? null)
  @ValidateIf((dto: PeriodoDto) => dto.tipoPeriodo === 'mes')
  @IsInt()
  @Min(1)
  @Max(12)
  mes?: number | null;
}
