import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();

    // Auto-convert Decimal fields to plain numbers for JSON serialization
    this.$use(async (params, next) => {
      const result = await next(params);
      return this.convertDecimals(result);
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  private convertDecimals(obj: unknown): unknown {
    if (obj === null || obj === undefined) return obj;
    if (obj instanceof Prisma.Decimal) return obj.toNumber();
    if (obj instanceof Date) return obj;
    if (Array.isArray(obj)) return obj.map((item) => this.convertDecimals(item));
    if (typeof obj === 'object') {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
        result[key] = this.convertDecimals(value);
      }
      return result;
    }
    return obj;
  }
}
