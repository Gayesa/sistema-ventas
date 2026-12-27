import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { webImageMulterOptions } from '../storage/multer.options';
import { WebAdminService } from './web-admin.service';
import { UpdateWebConfigDto } from './dto/update-web-config.dto';
import { UpdatePlanWebDto } from './dto/update-plan-web.dto';
import {
  CreateWebMediaDto,
  QueryWebMediaDto,
  ReorderWebMediaDto,
  UpdateWebMediaDto,
} from './dto/web-media.dto';
import {
  DeleteProductoImagenDto,
  UpdateProductoWebDto,
} from './dto/web-producto.dto';
import {
  QueryPedidosWebDto,
  UpdateEstadoPedidoWebDto,
} from './dto/pedido-web.dto';
import { UpdateMensajeLeidoDto } from './dto/mensaje-contacto.dto';

const TENANT_ADMIN_ROLES = [
  'ADMIN_TIENDA',
  'ADMIN',
  'SUPER_ADMIN',
  'SUPERADMIN',
];
const SUPERADMIN_ROLES = ['SUPER_ADMIN', 'SUPERADMIN'];

@Controller('web-admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
  }),
)
export class WebAdminController {
  constructor(private readonly webAdminService: WebAdminService) {}

  // ── Configuración Web ──

  @Get('config')
  @Roles(...TENANT_ADMIN_ROLES)
  getConfig() {
    return this.webAdminService.getOrCreateConfig();
  }

  @Put('config')
  @Roles(...TENANT_ADMIN_ROLES)
  updateConfig(@Body() dto: UpdateWebConfigDto) {
    return this.webAdminService.updateConfig(dto);
  }

  @Get('superadmin/planes')
  @Roles(...SUPERADMIN_ROLES)
  listAllPlanes() {
    return this.webAdminService.listAllPlanesBySuperAdmin();
  }

  @Patch('superadmin/plan/:empresaId')
  @Roles(...SUPERADMIN_ROLES)
  updatePlanWeb(
    @Param('empresaId', new ParseUUIDPipe({ version: '4' })) empresaId: string,
    @Body() dto: UpdatePlanWebDto,
  ) {
    return this.webAdminService.updatePlanWebBySuperAdmin(empresaId, dto);
  }

  // ── Identidad Visual (Logo & Favicon) ──

  @Post('upload/logo')
  @Roles(...TENANT_ADMIN_ROLES)
  @UseInterceptors(FileInterceptor('file', webImageMulterOptions))
  uploadLogo(@UploadedFile() file: Express.Multer.File) {
    return this.webAdminService.uploadLogo(file);
  }

  @Post('upload/favicon')
  @Roles(...TENANT_ADMIN_ROLES)
  @UseInterceptors(FileInterceptor('file', webImageMulterOptions))
  uploadFavicon(@UploadedFile() file: Express.Multer.File) {
    return this.webAdminService.uploadFavicon(file);
  }

  @Post('upload/hero-fijo')
  @Roles(...TENANT_ADMIN_ROLES)
  @UseInterceptors(FileInterceptor('file', webImageMulterOptions))
  uploadHeroFijo(@UploadedFile() file: Express.Multer.File) {
    return this.webAdminService.uploadHeroFijo(file);
  }

  // ── Carrusel y Galería ──

  @Get('media')
  @Roles(...TENANT_ADMIN_ROLES)
  listMedia(@Query() query: QueryWebMediaDto) {
    return this.webAdminService.listMedia(query.seccion);
  }

  @Post('media')
  @Roles(...TENANT_ADMIN_ROLES)
  @UseInterceptors(FileInterceptor('file', webImageMulterOptions))
  createMedia(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateWebMediaDto,
  ) {
    return this.webAdminService.createMedia(file, dto);
  }

  @Patch('media/reordenar')
  @Roles(...TENANT_ADMIN_ROLES)
  reorderMedia(@Body() dto: ReorderWebMediaDto) {
    return this.webAdminService.reorderMedia(dto);
  }

  @Patch('media/:id')
  @Roles(...TENANT_ADMIN_ROLES)
  updateMedia(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateWebMediaDto,
  ) {
    return this.webAdminService.updateMedia(id, dto);
  }

  @Delete('media/:id')
  @Roles(...TENANT_ADMIN_ROLES)
  deleteMedia(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.webAdminService.deleteMedia(id);
  }

  // ── Catálogo Web ──

  @Get('productos')
  @Roles(...TENANT_ADMIN_ROLES)
  listProductos() {
    return this.webAdminService.listProductosWeb();
  }

  @Patch('productos/:id/web')
  @Roles(...TENANT_ADMIN_ROLES)
  updateProductoWeb(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateProductoWebDto,
  ) {
    return this.webAdminService.updateProductoWeb(id, dto);
  }

  @Post('productos/:id/imagenes')
  @Roles(...TENANT_ADMIN_ROLES)
  @UseInterceptors(FileInterceptor('file', webImageMulterOptions))
  addProductoImagen(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.webAdminService.addProductoImagen(id, file);
  }

  @Delete('productos/:id/imagenes')
  @Roles(...TENANT_ADMIN_ROLES)
  removeProductoImagen(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() body?: DeleteProductoImagenDto,
    @Query('imageUrl') queryImageUrl?: string,
  ) {
    const targetUrl = body?.imageUrl || queryImageUrl;
    if (!targetUrl || !targetUrl.trim()) {
      throw new BadRequestException(
        'Debes indicar imageUrl en el body o query string para eliminar la imagen.',
      );
    }
    return this.webAdminService.removeProductoImagen(id, targetUrl);
  }

  // ── Pedidos Online (Plan Avanzado) ──

  @Get('pedidos')
  @Roles(...TENANT_ADMIN_ROLES)
  listPedidos(@Query() query: QueryPedidosWebDto) {
    return this.webAdminService.listPedidos(query);
  }

  @Patch('pedidos/:id/estado')
  @Roles(...TENANT_ADMIN_ROLES)
  updateEstadoPedido(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateEstadoPedidoWebDto,
  ) {
    return this.webAdminService.updateEstadoPedido(id, dto);
  }

  // ── Mensajes de Contacto (Plan Básico y Avanzado) ──

  @Get('mensajes')
  @Roles(...TENANT_ADMIN_ROLES)
  listMensajes() {
    return this.webAdminService.listMensajesContacto();
  }

  @Patch('mensajes/:id/leido')
  @Roles(...TENANT_ADMIN_ROLES)
  marcarMensajeLeido(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto?: UpdateMensajeLeidoDto,
  ) {
    return this.webAdminService.marcarMensajeLeido(
      id,
      dto?.leido !== undefined ? dto.leido : true,
    );
  }
}
