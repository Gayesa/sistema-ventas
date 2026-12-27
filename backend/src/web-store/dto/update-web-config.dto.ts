import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsHexColor,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import type {
  WebAnimacionCarrusel,
  WebMenuNavId,
  WebModoHero,
} from '../entities/web-store.types';

export class TemaColoresDto {
  @IsOptional()
  @IsHexColor({ message: 'primario debe ser un color hexadecimal válido' })
  primario?: string;

  @IsOptional()
  @IsHexColor({ message: 'secundario debe ser un color hexadecimal válido' })
  secundario?: string;

  @IsOptional()
  @IsHexColor({ message: 'acento debe ser un color hexadecimal válido' })
  acento?: string;

  @IsOptional()
  @IsHexColor({ message: 'fondo debe ser un color hexadecimal válido' })
  fondo?: string;

  @IsOptional()
  @IsHexColor({ message: 'texto debe ser un color hexadecimal válido' })
  texto?: string;

  @IsOptional()
  @IsHexColor({ message: 'botonTexto debe ser un color hexadecimal válido' })
  botonTexto?: string;
}

export class RedesSocialesDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  instagram?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  facebook?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  tiktok?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  youtube?: string | null;
}

export class InfoEmpresaDto {
  @IsOptional()
  @IsString()
  @MaxLength(180)
  nombreComercial?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  slogan?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  quienesSomos?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  mision?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  vision?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  direccion?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ciudad?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  whatsapp?: string | null;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsEmail({}, { message: 'emailContacto debe ser un correo válido' })
  @MaxLength(180)
  emailContacto?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  horarios?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  mapaEmbedUrl?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => RedesSocialesDto)
  redesSociales?: RedesSocialesDto;
}

export class ConfigEcommerceDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  costoEnvioBase?: number;

  @IsOptional()
  @Transform(({ value }) =>
    value === null || value === undefined || value === '' ? null : Number(value),
  )
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsNumber()
  @Min(0)
  envioGratisDesde?: number | null;

  @IsOptional()
  @IsBoolean()
  permiteContraentrega?: boolean;

  @IsOptional()
  @IsBoolean()
  permiteTransferencia?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  datosTransferencia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  mensajeWhatsappPedido?: string;

  @IsOptional()
  @IsBoolean()
  mostrarSinStock?: boolean;
}

export class HeroFijoDto {
  @IsOptional()
  @IsString()
  @MaxLength(1500)
  imagenUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitulo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  textoBoton?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  enlaceBoton?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(95)
  opacidadOverlay?: number;
}

export class MenuNavItemDto {
  @IsIn(['inicio', 'nosotros', 'galeria', 'productos', 'ubicacion', 'contacto'])
  id: WebMenuNavId;

  @IsString()
  @MaxLength(50)
  label: string;

  @IsBoolean()
  visible: boolean;
}

export class DisenoWebDto {
  @IsOptional()
  @IsIn(['CARRUSEL', 'IMAGEN_FIJA'])
  modoHero?: WebModoHero;

  @IsOptional()
  @IsIn(['FADE', 'SLIDE', 'ZOOM'])
  animacionCarrusel?: WebAnimacionCarrusel;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(2)
  @Max(20)
  velocidadCarruselSeg?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => HeroFijoDto)
  heroFijo?: HeroFijoDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MenuNavItemDto)
  menuNavegacion?: MenuNavItemDto[];
}

export class SeoConfigDto {
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsString()
  @MaxLength(160)
  metaTitle?: string | null;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsString()
  @MaxLength(320)
  metaDescription?: string | null;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsString()
  @MaxLength(400)
  palabrasClave?: string | null;
}

export class UpdateWebConfigDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug solo puede contener letras minúsculas, números y guiones',
  })
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  dominioPropio?: string | null;

  @IsOptional()
  @IsBoolean()
  publicada?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  bannerSuperiorTexto?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => TemaColoresDto)
  temaColores?: TemaColoresDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => InfoEmpresaDto)
  infoEmpresa?: InfoEmpresaDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ConfigEcommerceDto)
  configEcommerce?: ConfigEcommerceDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => DisenoWebDto)
  disenoWeb?: DisenoWebDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SeoConfigDto)
  seoConfig?: SeoConfigDto;
}
