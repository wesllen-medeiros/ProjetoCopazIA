import { IsEmail, IsOptional, MaxLength, ValidateIf } from 'class-validator';

export class TestarEmailDto {
  @IsOptional()
  @ValidateIf((_, v) => v != null && String(v).trim().length > 0)
  @IsEmail()
  @MaxLength(254)
  email?: string;
}
