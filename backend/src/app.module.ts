import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ReportesModule } from './reportes/reportes.module';
import { CatalogoModule } from './catalogo/catalogo.module';
import { SuperAdminModule } from './super-admin/super-admin.module';
import { ComprasModule } from './compras/compras.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { EmpresasModule } from './empresas/empresas.module';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { ClientesModule } from './clientes/clientes.module';
import { VentasModule } from './ventas/ventas.module';
import { HealthModule } from './health/health.module';
import { UploadModule } from './upload/upload.module';
import { StorageModule } from './storage/storage.module';
import { WebStoreModule } from './web-store/web-store.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join, resolve } from 'path';

import { ClsModule } from 'nestjs-cls';
import * as Joi from 'joi';

@Module({
  imports: [
    // ── Environment Configuration with Validation ──
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        `.env.${process.env.NODE_ENV || 'development'}`,
        '.env',
      ],
      validationSchema: Joi.object({
        // Database
        DB_HOST: Joi.string().default('localhost'),
        DB_PORT: Joi.number().default(5432),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_DATABASE: Joi.string().required(),
        DB_SYNCHRONIZE: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false')).default(false),
        // JWT
        JWT_SECRET: Joi.string().min(32).required(),
        JWT_EXPIRATION: Joi.string().default('8h'),
        // App
        PORT: Joi.number().default(3000),
        CORS_ORIGIN: Joi.string().default('http://localhost:4200'),
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
        // Optional Cloudflare R2 / S3 Storage
        R2_ENDPOINT: Joi.string().allow('').optional(),
        R2_BUCKET: Joi.string().allow('').optional(),
        R2_ACCESS_KEY_ID: Joi.string().allow('').optional(),
        R2_SECRET_ACCESS_KEY: Joi.string().allow('').optional(),
        R2_PUBLIC_URL: Joi.string().allow('').optional(),
        // Optional SMTP Email Notifications
        SMTP_HOST: Joi.string().allow('').optional(),
        SMTP_PORT: Joi.alternatives().try(Joi.number(), Joi.string().allow('')).optional(),
        SMTP_USER: Joi.string().allow('').optional(),
        SMTP_PASS: Joi.string().allow('').optional(),
        SMTP_FROM: Joi.string().allow('').optional(),
      }),
      validationOptions: {
        abortEarly: true,
      },
    }),

    // ── CLS for Multi-Tenant Context ──
    ClsModule.forRoot({
      global: true,
      middleware: { 
        mount: true,
        setup: (cls, req) => {
          // Extract empresa_id from the validated token (set by JwtAuthGuard)
          // or from the x-empresa-id header for routes that don't use JwtAuthGuard (e.g. login)
          const empresaId = req.headers['x-empresa-id'];
          if (empresaId) {
            cls.set('empresa_id', empresaId);
          }
          // Note: If no empresa_id is provided, services that require it will 
          // get undefined and queries will return empty results (safe default).
          // This is intentional — no fallback UUID prevents data leakage.
        }
      },
    }),

    // ── Database — Credentials from Environment ──
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_DATABASE'),
        autoLoadEntities: true,
        synchronize: String(config.get('DB_SYNCHRONIZE')) === 'true', // Configurable for development
      }),
    }),

    // ── JWT — Global Module ──
    JwtModule.registerAsync({
      global: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: config.get<string>('JWT_EXPIRATION') as any },
      }),
    }),

    // ── Feature Modules ──
    HealthModule,
    ReportesModule,
    CatalogoModule,
    SuperAdminModule,
    ComprasModule,
    UsuariosModule,
    EmpresasModule,
    ProveedoresModule,
    ClientesModule,
    VentasModule,
    UploadModule,
    StorageModule,
    WebStoreModule,

    // ── Servir Archivos Estáticos (Logos, imágenes) ──
    ServeStaticModule.forRoot(
      {
        rootPath: resolve(process.cwd(), 'uploads'),
        serveRoot: '/api/uploads',
      },
      {
        rootPath: resolve(process.cwd(), 'uploads'),
        serveRoot: '/uploads',
      },
    ),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
