import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { json, urlencoded } from 'express';
import { WebDomainCacheService } from './web-store/web-domain-cache.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const webDomainCache = app.get(WebDomainCacheService);

  app.setGlobalPrefix('api');

  // ── Dynamic CORS from environment + active multi-tenant custom domains ──
  const corsOrigin = configService.get<string>('CORS_ORIGIN', 'http://localhost:4200');
  const staticOrigins = new Set(
    corsOrigin
      .split(',')
      .map((o: string) => o.trim())
      .filter((o: string) => o.length > 0),
  );

  app.enableCors({
    origin: (
      requestOrigin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // 1. Allow requests without Origin header (Postman, curl, server-to-server)
      if (!requestOrigin) {
        return callback(null, true);
      }

      // 2. Allow all origins configured in CORS_ORIGIN
      if (staticOrigins.has('*') || staticOrigins.has(requestOrigin)) {
        return callback(null, true);
      }

      // 3. Check 60s cached custom domains (https://domain and https://www.domain)
      webDomainCache
        .isAllowedOrigin(requestOrigin)
        .then((allowed) => callback(null, allowed))
        .catch(() => callback(null, false));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-empresa-id'],
  });

  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
  console.log(`🚀 Backend running on port ${port} | ENV: ${configService.get('NODE_ENV')}`);
}
bootstrap();

