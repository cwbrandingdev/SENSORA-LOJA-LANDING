import { IsNotEmpty, IsString, Length } from 'class-validator';

export class VerificarCodigoDto {
  @IsString()
  @IsNotEmpty()
  desafioId: string;

  @IsString()
  @Length(6, 6)
  codigo: string;
}
