import { IsArray, IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateAgentConfigDto {
  @IsString()
  @MaxLength(120)
  tipo!: string;

  @IsString()
  @MaxLength(200)
  nome!: string;

  @IsString()
  @MaxLength(50000)
  instrucaoSistema!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  objetivosEstrategicos?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tonalidade?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  proatividade?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  inovacao?: string;

  @IsOptional()
  @IsBoolean()
  eAtual?: boolean;
}
