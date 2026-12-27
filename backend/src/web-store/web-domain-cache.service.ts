import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { WebConfiguracion } from './entities/web-configuracion.entity';

const CACHE_TTL_MS = 60_000; // 60 seconds

@Injectable()
export class WebDomainCacheService {
  private readonly logger = new Logger(WebDomainCacheService.name);
  private cachedDomains = new Set<string>();
  private lastRefreshedAt = 0;
  private refreshPromise: Promise<void> | null = null;

  constructor(
    @InjectRepository(WebConfiguracion)
    private readonly webConfigRepo: Repository<WebConfiguracion>,
  ) {}

  invalidateCache(): void {
    this.lastRefreshedAt = 0;
  }

  async isAllowedOrigin(requestOrigin: string): Promise<boolean> {
    let parsed: URL;
    try {
      parsed = new URL(requestOrigin);
    } catch {
      return false;
    }

    if (parsed.protocol !== 'https:') {
      return false;
    }

    const normalizedHost = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!normalizedHost) {
      return false;
    }

    await this.ensureCacheFresh();
    return this.cachedDomains.has(normalizedHost);
  }

  private async ensureCacheFresh(): Promise<void> {
    const now = Date.now();
    if (now - this.lastRefreshedAt < CACHE_TTL_MS && this.lastRefreshedAt > 0) {
      return;
    }

    if (!this.refreshPromise) {
      this.refreshPromise = this.refreshDomains().finally(() => {
        this.refreshPromise = null;
      });
    }

    await this.refreshPromise;
  }

  private async refreshDomains(): Promise<void> {
    try {
      const rows = await this.webConfigRepo.find({
        select: { dominioPropio: true },
        where: { dominioPropio: Not(IsNull()) },
      });

      const nextSet = new Set<string>();
      for (const row of rows) {
        if (row.dominioPropio) {
          const clean = row.dominioPropio
            .trim()
            .toLowerCase()
            .replace(/^https?:\/\//, '')
            .replace(/^www\./, '')
            .replace(/\/.*$/, '');
          if (clean) {
            nextSet.add(clean);
          }
        }
      }

      this.cachedDomains = nextSet;
      this.lastRefreshedAt = Date.now();
    } catch (error: any) {
      this.logger.warn(
        `Failed to refresh custom domains cache for CORS: ${error?.message ?? error}`,
      );
    }
  }
}
