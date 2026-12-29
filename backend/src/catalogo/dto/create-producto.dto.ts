import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateProductoDto {
  @IsString()
  nombre: string;

  @IsString()
  codigo: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsString()
  categoria_padre_id?: string;

  @IsOptional()
  @IsString()
  subcategoria_id?: string;

  @IsOptional()
  @IsString()
  proveedor_id?: string;

  @IsOptional()
  @IsString()
  unidad_medida?: string;

  @IsOptional()
  @IsString()
  foto_url?: string | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precio_compra: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precio_venta: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  stock_minimo?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsBoolean()
  controla_lotes?: boolean;

  @IsOptional()
  @IsString()
  rentabilidad_mensaje?: string | null;

  @IsOptional()
  @IsBoolean()
  aplicaIva?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  porcentajeIva?: number;
}
