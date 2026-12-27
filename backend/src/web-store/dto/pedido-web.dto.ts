import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsEnum,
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
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { EstadoPedidoWeb, MetodoPagoWeb } from '../entities/web-store.types';

export class CreatePedidoWebItemDto {
  @IsUUID('4', { message: 'productoId debe ser un UUID válido' })
  productoId: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01, { message: 'La cantidad debe ser mayor a cero' })
  cantidad: number;
}

export class CreatePedidoWebDto {
  @IsString()
  @IsNotEmpty({ message: 'clienteNombre es requerido' })
  @MaxLength(180)
  clienteNombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  clienteDocumento?: string | null;

  @IsString()
  @IsNotEmpty({ message: 'clienteTelefono es requerido' })
  @MaxLength(40)
  clienteTelefono: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsEmail({}, { message: 'clienteEmail debe ser un correo válido' })
  @MaxLength(180)
  clienteEmail?: string | null;

  @IsString()
  @IsNotEmpty({ message: 'direccionEntrega es requerida' })
  @MaxLength(500)
  direccionEntrega: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ciudadEntrega?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notasCliente?: string | null;

  @IsEnum(MetodoPagoWeb, {
    message: `metodoPago debe ser uno de: ${Object.values(MetodoPagoWeb).join(', ')}`,
  })
  metodoPago: MetodoPagoWeb;

  @IsArray()
  @ArrayMinSize(1, { message: 'El pedido debe incluir al menos un producto' })
  @ValidateNested({ each: true })
  @Type(() => CreatePedidoWebItemDto)
  items: CreatePedidoWebItemDto[];
}

export class UpdateEstadoPedidoWebDto {
  @IsEnum(EstadoPedidoWeb, {
    message: `estado debe ser uno de: ${Object.values(EstadoPedidoWeb).join(', ')}`,
  })
  estado: EstadoPedidoWeb;
}

export class QueryPedidosWebDto {
  @IsOptional()
  @IsEnum(EstadoPedidoWeb, {
    message: `estado debe ser uno de: ${Object.values(EstadoPedidoWeb).join(', ')}`,
  })
  estado?: EstadoPedidoWeb;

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
  limit?: number = 20;
}
