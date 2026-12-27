import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { WebMediaSeccion } from './web-store.types';

@Entity('web_media_items')
@Index(['empresaId', 'seccion', 'orden'])
export class WebMediaItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'empresa_id', type: 'uuid' })
  empresaId: string;

  @Column({
    type: 'enum',
    enum: WebMediaSeccion,
    enumName: 'web_media_seccion_enum',
  })
  seccion: WebMediaSeccion;

  @Column({ name: 'imagen_url', type: 'text' })
  imagenUrl: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  titulo: string | null;

  @Column({ type: 'varchar', length: 400, nullable: true })
  subtitulo: string | null;

  @Column({ name: 'texto_boton', type: 'varchar', length: 80, nullable: true })
  textoBoton: string | null;

  @Column({ name: 'enlace_boton', type: 'varchar', length: 500, nullable: true })
  enlaceBoton: string | null;

  @Column({ type: 'int', default: 0 })
  orden: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
