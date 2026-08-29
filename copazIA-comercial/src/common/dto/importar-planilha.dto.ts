import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsString, Matches, Max, Min, ValidateIf } from 'class-validator';
import { TIPOS_PERIODO_IMPORTACAO, type TipoPeriodoImportacao } from '../periodo';

function paraInteiro(valor: unknown): number | undefined {
  if (valor === '' || valor == null) return undefined;
  const n = Number(valor);
  return Number.isFinite(n) ? n : undefined;
}

export class ImportarPlanilhaDto {
  @IsIn(TIPOS_PERIODO_IMPORTACAO)
  tipoPeriodo: TipoPeriodoImportacao;

  @ValidateIf((dto: ImportarPlanilhaDto) => dto.tipoPeriodo === 'intervalo')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dataInicio?: string;

  @ValidateIf((dto: ImportarPlanilhaDto) => dto.tipoPeriodo === 'intervalo')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dataFim?: string;

  @Transform(({ value }) => paraInteiro(value))
  @ValidateIf((dto: ImportarPlanilhaDto) => dto.tipoPeriodo !== 'intervalo')
  @IsInt()
  @Min(2000)
  @Max(2100)
  ano?: number;

  @Transform(({ value }) => paraInteiro(value) ?? null)
  @ValidateIf((dto: ImportarPlanilhaDto) => dto.tipoPeriodo === 'mes' || dto.tipoPeriodo === 'dia')
  @IsInt()
  @Min(1)
  @Max(12)
  mes?: number | null;

  @Transform(({ value }) => paraInteiro(value) ?? null)
  @ValidateIf((dto: ImportarPlanilhaDto) => dto.tipoPeriodo === 'dia')
  @IsInt()
  @Min(1)
  @Max(31)
  dia?: number | null;
}
