import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Empresa } from '../empresas/entities/empresa.entity';
import { Producto } from '../catalogo/entities/producto.entity';
import { ProductoVariante } from '../catalogo/entities/producto-variante.entity';
import { InventarioLote } from '../inventario/entities/inventario-lote.entity';
import { StorageModule } from '../storage/storage.module';
import { WebConfiguracion } from './entities/web-configuracion.entity';
import { WebMediaItem } from './entities/web-media-item.entity';
import { PedidoWeb } from './entities/pedido-web.entity';
import { PedidoWebDetalle } from './entities/pedido-web-detalle.entity';
import { MensajeContactoWeb } from './entities/mensaje-contacto-web.entity';
import { WebDomainCacheService } from './web-domain-cache.service';
import { WebMailService } from './web-mail.service';
import { WebAdminService } from './web-admin.service';
import { WebPublicService } from './web-public.service';
import { WebAdminController } from './web-admin.controller';
import { WebPublicController } from './web-public.controller';

@Module({
  imports: [
    StorageModule,
    TypeOrmModule.forFeature([
      WebConfiguracion,
      WebMediaItem,
      PedidoWeb,
      PedidoWebDetalle,
      MensajeContactoWeb,
      Empresa,
      Producto,
      ProductoVariante,
      InventarioLote,
    ]),
  ],
  controllers: [WebAdminController, WebPublicController],
  providers: [
    WebDomainCacheService,
    WebMailService,
    WebAdminService,
    WebPublicService,
  ],
  exports: [
    WebDomainCacheService,
    WebMailService,
    WebAdminService,
    WebPublicService,
  ],
})
export class WebStoreModule {}
