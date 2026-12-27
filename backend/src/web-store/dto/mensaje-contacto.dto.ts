import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateMensajeContactoDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es requerido' })
  @MaxLength(180)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  telefono?: string | null;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsEmail({}, { message: 'El correo electrónico no es válido' })
  @MaxLength(180)
  email?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  asunto?: string | null;

  @IsString()
  @IsNotEmpty({ message: 'El mensaje es requerido' })
  @MaxLength(4000)
  mensaje: string;
}

export class UpdateMensajeLeidoDto {
  @IsOptional()
  @IsBoolean()
  leido?: boolean;
}
