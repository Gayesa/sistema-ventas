import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddWebStoreModule1766000000000 implements MigrationInterface {
  name = 'AddWebStoreModule1766000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // 1. Additive columns on productos
    await queryRunner.query(`
      ALTER TABLE "productos"
      ADD COLUMN IF NOT EXISTS "mostrar_en_web" boolean NOT NULL DEFAULT false
    `);
    await queryRunner.query(`
      ALTER TABLE "productos"
      ADD COLUMN IF NOT EXISTS "precio_web" numeric(12,2)
    `);
    await queryRunner.query(`
      ALTER TABLE "productos"
      ADD COLUMN IF NOT EXISTS "descripcion_web" text
    `);
    await queryRunner.query(`
      ALTER TABLE "productos"
      ADD COLUMN IF NOT EXISTS "imagenes_web" jsonb NOT NULL DEFAULT '[]'::jsonb
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_productos_empresa_mostrar_web"
      ON "productos" ("empresa_id", "mostrar_en_web")
      WHERE "is_active" = true AND "mostrar_en_web" = true
    `);

    // 2. Enum types
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'web_plan_enum') THEN
          CREATE TYPE "web_plan_enum" AS ENUM ('NINGUNO', 'BASICO', 'AVANZADO');
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'web_media_seccion_enum') THEN
          CREATE TYPE "web_media_seccion_enum" AS ENUM ('CARRUSEL', 'GALERIA');
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pedido_web_metodo_pago_enum') THEN
          CREATE TYPE "pedido_web_metodo_pago_enum" AS ENUM ('CONTRAENTREGA', 'TRANSFERENCIA', 'WHATSAPP', 'PASARELA');
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pedido_web_estado_enum') THEN
          CREATE TYPE "pedido_web_estado_enum" AS ENUM ('PENDIENTE', 'CONFIRMADO', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO', 'CANCELADO');
        END IF;
      END $$;
    `);

    // 3. web_configuraciones
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "web_configuraciones" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "empresa_id" uuid NOT NULL,
        "slug" varchar(120) NOT NULL,
        "dominio_propio" varchar(255),
        "plan_web" "web_plan_enum" NOT NULL DEFAULT 'BASICO',
        "publicada" boolean NOT NULL DEFAULT false,
        "tema_colores" jsonb NOT NULL DEFAULT '{"primario":"#2563eb","secundario":"#0f172a","acento":"#10b981","fondo":"#ffffff","texto":"#1e293b","botonTexto":"#ffffff"}'::jsonb,
        "logo_url" text,
        "favicon_url" text,
        "banner_superior_texto" varchar(255),
        "info_empresa" jsonb NOT NULL DEFAULT '{"nombreComercial":"","slogan":"","quienesSomos":"","mision":"","vision":"","direccion":"","ciudad":"","telefono":"","whatsapp":"","emailContacto":"","horarios":"","mapaEmbedUrl":"","redesSociales":{"instagram":"","facebook":"","tiktok":"","youtube":""}}'::jsonb,
        "config_ecommerce" jsonb NOT NULL DEFAULT '{"costoEnvioBase":0,"envioGratisDesde":null,"permiteContraentrega":true,"permiteTransferencia":false,"datosTransferencia":"","mensajeWhatsappPedido":"Hola, acabo de realizar un pedido en tu tienda online.","mostrarSinStock":false}'::jsonb,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_web_configuraciones_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_web_configuraciones_empresa_id" UNIQUE ("empresa_id"),
        CONSTRAINT "UQ_web_configuraciones_slug" UNIQUE ("slug"),
        CONSTRAINT "UQ_web_configuraciones_dominio_propio" UNIQUE ("dominio_propio")
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_web_configuraciones_empresa_id"
      ON "web_configuraciones" ("empresa_id")
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_web_configuraciones_slug"
      ON "web_configuraciones" ("slug")
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_web_configuraciones_dominio_propio"
      ON "web_configuraciones" ("dominio_propio")
      WHERE "dominio_propio" IS NOT NULL
    `);

    // 4. web_media_items
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "web_media_items" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "empresa_id" uuid NOT NULL,
        "seccion" "web_media_seccion_enum" NOT NULL,
        "imagen_url" text NOT NULL,
        "titulo" varchar(200),
        "subtitulo" varchar(400),
        "texto_boton" varchar(80),
        "enlace_boton" varchar(500),
        "orden" integer NOT NULL DEFAULT 0,
        "activo" boolean NOT NULL DEFAULT true,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_web_media_items_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_web_media_items_empresa_id"
      ON "web_media_items" ("empresa_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_web_media_items_empresa_seccion_orden"
      ON "web_media_items" ("empresa_id", "seccion", "orden")
    `);

    // 5. pedidos_web
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "pedidos_web" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "empresa_id" uuid NOT NULL,
        "numero_pedido" varchar(40) NOT NULL,
        "cliente_nombre" varchar(180) NOT NULL,
        "cliente_documento" varchar(50),
        "cliente_telefono" varchar(40) NOT NULL,
        "cliente_email" varchar(180),
        "direccion_entrega" text NOT NULL,
        "ciudad_entrega" varchar(120),
        "notas_cliente" text,
        "metodo_pago" "pedido_web_metodo_pago_enum" NOT NULL,
        "estado" "pedido_web_estado_enum" NOT NULL DEFAULT 'PENDIENTE',
        "subtotal" numeric(12,2) NOT NULL,
        "costo_envio" numeric(12,2) NOT NULL DEFAULT 0,
        "total" numeric(12,2) NOT NULL,
        "venta_id" uuid,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_pedidos_web_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_pedidos_web_empresa_numero" UNIQUE ("empresa_id", "numero_pedido")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_pedidos_web_empresa_id"
      ON "pedidos_web" ("empresa_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_pedidos_web_empresa_estado"
      ON "pedidos_web" ("empresa_id", "estado")
    `);

    // 6. pedidos_web_detalles
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "pedidos_web_detalles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "pedido_web_id" uuid NOT NULL,
        "producto_id" uuid NOT NULL,
        "nombre_producto_snapshot" varchar(200) NOT NULL,
        "cantidad" numeric(12,2) NOT NULL,
        "precio_unitario" numeric(12,2) NOT NULL,
        "subtotal" numeric(12,2) NOT NULL,
        CONSTRAINT "PK_pedidos_web_detalles_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_pedidos_web_detalles_pedido"
          FOREIGN KEY ("pedido_web_id")
          REFERENCES "pedidos_web" ("id")
          ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_pedidos_web_detalles_pedido_web_id"
      ON "pedidos_web_detalles" ("pedido_web_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "pedidos_web_detalles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "pedidos_web"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "web_media_items"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "web_configuraciones"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "pedido_web_estado_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "pedido_web_metodo_pago_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "web_media_seccion_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "web_plan_enum"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_productos_empresa_mostrar_web"`);
    await queryRunner.query(`ALTER TABLE "productos" DROP COLUMN IF EXISTS "imagenes_web"`);
    await queryRunner.query(`ALTER TABLE "productos" DROP COLUMN IF EXISTS "descripcion_web"`);
    await queryRunner.query(`ALTER TABLE "productos" DROP COLUMN IF EXISTS "precio_web"`);
    await queryRunner.query(`ALTER TABLE "productos" DROP COLUMN IF EXISTS "mostrar_en_web"`);
  }
}
