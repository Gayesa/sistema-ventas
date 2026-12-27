import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddWebDesignSeoAndMessages1766300000000
  implements MigrationInterface
{
  name = 'AddWebDesignSeoAndMessages1766300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      ALTER TABLE "web_configuraciones"
      ADD COLUMN IF NOT EXISTS "diseno_web" jsonb NOT NULL DEFAULT '{"modoHero":"CARRUSEL","animacionCarrusel":"ZOOM","velocidadCarruselSeg":5,"heroFijo":{"imagenUrl":null,"titulo":"","subtitulo":"","textoBoton":"Contáctanos","enlaceBoton":"#contacto","opacidadOverlay":60},"menuNavegacion":[{"id":"inicio","label":"Inicio","visible":true},{"id":"nosotros","label":"Nosotros","visible":true},{"id":"galeria","label":"Galería","visible":true},{"id":"productos","label":"Productos","visible":true},{"id":"ubicacion","label":"Ubicación","visible":true},{"id":"contacto","label":"Contacto","visible":true}]}'::jsonb
    `);

    await queryRunner.query(`
      ALTER TABLE "web_configuraciones"
      ADD COLUMN IF NOT EXISTS "seo_config" jsonb NOT NULL DEFAULT '{"metaTitle":null,"metaDescription":null,"palabrasClave":null}'::jsonb
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "mensajes_contacto_web" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "empresa_id" uuid NOT NULL,
        "nombre" varchar(180) NOT NULL,
        "telefono" varchar(40),
        "email" varchar(180),
        "asunto" varchar(200),
        "mensaje" text NOT NULL,
        "leido" boolean NOT NULL DEFAULT false,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_mensajes_contacto_web_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mensajes_contacto_web_empresa_id"
      ON "mensajes_contacto_web" ("empresa_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mensajes_contacto_web_empresa_leido"
      ON "mensajes_contacto_web" ("empresa_id", "leido")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "mensajes_contacto_web"`);
    await queryRunner.query(
      `ALTER TABLE "web_configuraciones" DROP COLUMN IF EXISTS "seo_config"`,
    );
    await queryRunner.query(
      `ALTER TABLE "web_configuraciones" DROP COLUMN IF EXISTS "diseno_web"`,
    );
  }
}
