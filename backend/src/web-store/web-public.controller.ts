import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { WebPublicService } from './web-public.service';
import { QueryPublicProductosDto } from './dto/web-producto.dto';
import { CreatePedidoWebDto } from './dto/pedido-web.dto';
import { CreateMensajeContactoDto } from './dto/mensaje-contacto.dto';

@Controller('public/web')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
  }),
)
export class WebPublicController {
  constructor(private readonly webPublicService: WebPublicService) {}

  @Get('resolve')
  resolveSite(
    @Query('host') host?: string,
    @Query('slug') slug?: string,
  ) {
    return this.webPublicService.resolvePublicSite({ host, slug });
  }

  @Get(':slug/productos')
  getPublicProductos(
    @Param('slug') slug: string,
    @Query() query: QueryPublicProductosDto,
  ) {
    return this.webPublicService.getPublicProductos(slug, query);
  }

  @Post(':slug/pedidos')
  createPublicPedido(
    @Param('slug') slug: string,
    @Body() dto: CreatePedidoWebDto,
  ) {
    return this.webPublicService.createPublicPedido(slug, dto);
  }

  @Post(':slug/contacto')
  createPublicContacto(
    @Param('slug') slug: string,
    @Body() dto: CreateMensajeContactoDto,
  ) {
    return this.webPublicService.createPublicContacto(slug, dto);
  }

  @Get(':slug')
  resolveBySlug(@Param('slug') slug: string) {
    return this.webPublicService.resolvePublicSite({ slug });
  }
}
