import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { PedidoWeb } from './pedido-web.entity';

@Entity('pedidos_web_detalles')
export class PedidoWebDetalle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'pedido_web_id', type: 'uuid' })
  pedidoWebId: string;

  @ManyToOne(() => PedidoWeb, (pedido) => pedido.detalles, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'pedido_web_id' })
  pedidoWeb: PedidoWeb;

  @Column({ name: 'producto_id', type: 'uuid' })
  productoId: string;

  @Column({ name: 'nombre_producto_snapshot', type: 'varchar', length: 200 })
  nombreProductoSnapshot: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  cantidad: number;

  @Column({ name: 'precio_unitario', type: 'decimal', precision: 12, scale: 2 })
  precioUnitario: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: number;
}
