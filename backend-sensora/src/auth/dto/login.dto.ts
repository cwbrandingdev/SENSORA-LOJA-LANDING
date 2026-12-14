import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { NormalizarEmail } from '../../common/utils/email.util';

export class LoginDto {
  @NormalizarEmail()
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  senha: string;

  // Aparelho que já confirmou o código antes.
  @IsOptional()
  @IsString()
  dispositivoToken?: string;
}
