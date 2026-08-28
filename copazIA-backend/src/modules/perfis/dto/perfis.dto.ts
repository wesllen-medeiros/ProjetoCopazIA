import { IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CriarPerfilDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nome!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descricao?: string;
}

export class AtualizarPerfilDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descricao?: string | null;
}

export class RecursosPerfilDto {
  @IsArray()
  @IsString({ each: true })
  codigos!: string[];
}
