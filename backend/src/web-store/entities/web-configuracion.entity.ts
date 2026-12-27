import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import {
  PlanWeb,
  DEFAULT_TEMA_COLORES,
  DEFAULT_INFO_EMPRESA,
  DEFAULT_CONFIG_ECOMMERCE,
  DEFAULT_DISENO_WEB,
  DEFAULT_SEO_CONFIG,
} from './web-store.types';
import type {
  WebTemaColores,
  WebInfoEmpresa,
  WebConfigEcommerce,
  WebDisenoConfig,
  WebSeoConfig,
} from './web-store.types';

@Entity('web_configuraciones')
export class WebConfiguracion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ name: 'empresa_id', type: 'uuid', unique: true })
  empresaId: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @Index({ unique: true })
  @Column({
    name: 'dominio_propio',
    type: 'varchar',
    length: 255,
    unique: true,
    nullable: true,
  })
  dominioPropio: string | null;

  @Column({
    name: 'plan_web',
    type: 'enum',
    enum: PlanWeb,
    enumName: 'web_plan_enum',
    default: PlanWeb.BASICO,
  })
  planWeb: PlanWeb;

  @Column({ type: 'boolean', default: false })
  publicada: boolean;

  @Column({
    name: 'tema_colores',
    type: 'jsonb',
    default: () => `'${JSON.stringify(DEFAULT_TEMA_COLORES)}'`,
  })
  temaColores: WebTemaColores;

  @Column({ name: 'logo_url', type: 'text', nullable: true })
  logoUrl: string | null;

  @Column({ name: 'favicon_url', type: 'text', nullable: true })
  faviconUrl: string | null;

  @Column({
    name: 'banner_superior_texto',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  bannerSuperiorTexto: string | null;

  @Column({
    name: 'info_empresa',
    type: 'jsonb',
    default: () => `'${JSON.stringify(DEFAULT_INFO_EMPRESA)}'`,
  })
  infoEmpresa: WebInfoEmpresa;

  @Column({
    name: 'config_ecommerce',
    type: 'jsonb',
    default: () => `'${JSON.stringify(DEFAULT_CONFIG_ECOMMERCE)}'`,
  })
  configEcommerce: WebConfigEcommerce;

  @Column({
    name: 'diseno_web',
    type: 'jsonb',
    default: () => `'${JSON.stringify(DEFAULT_DISENO_WEB)}'`,
  })
  disenoWeb: WebDisenoConfig;

  @Column({
    name: 'seo_config',
    type: 'jsonb',
    default: () => `'${JSON.stringify(DEFAULT_SEO_CONFIG)}'`,
  })
  seoConfig: WebSeoConfig;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
