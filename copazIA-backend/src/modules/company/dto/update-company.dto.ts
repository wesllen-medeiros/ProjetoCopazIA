import { IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCompanyDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  nomeEmpresa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  setor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  missao?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  visao?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  valores?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  stackTecnologica?: string[];

  @IsOptional()
  objetivosEstrategicos?: unknown[];

  @IsOptional()
  gargalosConhecidos?: unknown[];
}
