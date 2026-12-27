import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from 'typeorm';
import { EstadoPedidoWeb, MetodoPagoWeb } from './web-store.types';
import { PedidoWebDetalle } from './pedido-web-detalle.entity';

@Entity('pedidos_web')
@Unique(['empresaId', 'numeroPedido'])
@Index(['empresaId', 'estado'])
export class PedidoWeb {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'empresa_id', type: 'uuid' })
  empresaId: string;

  @Column({ name: 'numero_pedido', type: 'varchar', length: 40 })
  numeroPedido: string;

  @Column({ name: 'cliente_nombre', type: 'varchar', length: 180 })
  clienteNombre: string;

  @Column({ name: 'cliente_documento', type: 'varchar', length: 50, nullable: true })
  clienteDocumento: string | null;

  @Column({ name: 'cliente_telefono', type: 'varchar', length: 40 })
  clienteTelefono: string;

  @Column({ name: 'cliente_email', type: 'varchar', length: 180, nullable: true })
  clienteEmail: string | null;

  @Column({ name: 'direccion_entrega', type: 'text' })
  direccionEntrega: string;

  @Column({ name: 'ciudad_entrega', type: 'varchar', length: 120, nullable: true })
  ciudadEntrega: string | null;

  @Column({ name: 'notas_cliente', type: 'text', nullable: true })
  notasCliente: string | null;

  @Column({
    name: 'metodo_pago',
    type: 'enum',
    enum: MetodoPagoWeb,
    enumName: 'pedido_web_metodo_pago_enum',
  })
  metodoPago: MetodoPagoWeb;

  @Column({
    type: 'enum',
    enum: EstadoPedidoWeb,
    enumName: 'pedido_web_estado_enum',
    default: EstadoPedidoWeb.PENDIENTE,
  })
  estado: EstadoPedidoWeb;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: number;

  @Column({ name: 'costo_envio', type: 'decimal', precision: 12, scale: 2, default: 0 })
  costoEnvio: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total: number;

  @Column({ name: 'venta_id', type: 'uuid', nullable: true })
  ventaId: string | null;

  @OneToMany(() => PedidoWebDetalle, (detalle) => detalle.pedidoWeb, {
    cascade: true,
  })
  detalles: PedidoWebDetalle[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
