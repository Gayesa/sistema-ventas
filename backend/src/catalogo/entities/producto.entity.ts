import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { ProductoVariante } from './producto-variante.entity';
import { Categoria } from './categoria.entity';
import { InventarioLote } from '../../inventario/entities/inventario-lote.entity';

@Entity('productos')
export class Producto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  empresa_id: string;

  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'uuid', nullable: true })
  categoria_id: string;

  @Column({ type: 'uuid', nullable: true })
  proveedor_id: string;

  @Column({ type: 'varchar', length: 50, default: 'Unidad' })
  unidad_medida: string;

  @ManyToOne(() => Categoria)
  @JoinColumn({ name: 'categoria_id' })
  categoria: Categoria;

  @Column({ type: 'boolean', default: false })
  es_compuesto: boolean;

  @Column({ type: 'text', nullable: true })
  imagen_url: string;

  @Column({ type: 'boolean', default: false })
  controla_lotes: boolean;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  stock_total: number;

  @OneToMany(() => ProductoVariante, (variante) => variante.producto)
  variantes: ProductoVariante[];

  @OneToMany(() => InventarioLote, (lote) => lote.producto)
  lotes: InventarioLote[];

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ name: 'aplica_iva', type: 'boolean', default: false })
  aplicaIva: boolean;

  @Column({ name: 'porcentaje_iva', type: 'decimal', precision: 5, scale: 2, default: 0 })
  porcentajeIva: number;

  @Column({ name: 'mostrar_en_web', type: 'boolean', default: false })
  mostrarEnWeb: boolean;

  @Column({ name: 'precio_web', type: 'decimal', precision: 12, scale: 2, nullable: true })
  precioWeb: number | null;

  @Column({ name: 'descripcion_web', type: 'text', nullable: true })
  descripcionWeb: string | null;

  @Column({ name: 'imagenes_web', type: 'jsonb', default: () => "'[]'" })
  imagenesWeb: string[];

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updated_at: Date;
}
