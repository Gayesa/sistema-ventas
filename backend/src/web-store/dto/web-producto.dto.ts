import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class UpdateProductoWebDto {
  @IsOptional()
  @IsBoolean()
  mostrarEnWeb?: boolean;

  @IsOptional()
  @Transform(({ value }) =>
    value === null || value === undefined || value === '' ? null : Number(value),
  )
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioWeb?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  descripcionWeb?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imagenesWeb?: string[];
}

export class DeleteProductoImagenDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string;
}

export class QueryPublicProductosDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 24;

  @IsOptional()
  @IsUUID('4')
  categoriaId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
