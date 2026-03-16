import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AppLogger } from './common/logger/app-logger.service';

async function bootstrap() {
  const logger = new AppLogger();
  const app = await NestFactory.create(AppModule, { logger });
  const config = app.get(ConfigService);

  // Validate critical secrets in production
  if (config.get('NODE_ENV') === 'production') {
    const insecureSecretValues = new Set([
      '',
      'changeme',
      'change-me',
      'change-this',
      'change-this-in-production',
      'dev-secret-change-me',
      'default-jwt-secret',
      'jwt-secret',
      'secret',
      'password',
      'change-this-to-a-random-64-char-string-in-production',
    ]);

    const assertStrongSecret = (value: string | undefined, name: string) => {
      const secret = (value || '').trim();
      if (secret.length < 32 || insecureSecretValues.has(secret.toLowerCase())) {
        throw new Error(`FATAL: ${name} must be a strong random secret (>= 32 chars) in production`);
      }
    };

    assertStrongSecret(config.get<string>('JWT_SECRET'), 'JWT_SECRET');
    assertStrongSecret(config.get<string>('JWT_REFRESH_SECRET'), 'JWT_REFRESH_SECRET');
  }

  // Security
  app.use(helmet());
  app.enableCors({
    origin: config.get('CORS_ORIGINS', 'http://localhost:3000').split(','),
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // Global prefix
  app.setGlobalPrefix('v1');

  // Global pipes, filters, interceptors
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  // Swagger (dev only)
  if (config.get('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('KINSAEP POS API')
      .setDescription(
        'REST API for KINSAEP Point of Sale system.\n\n' +
        '## Modules\n' +
        '- **Auth** – Register, Login, Token refresh, Change password\n' +
        '- **Dashboard** – Stats, Sales summary, Top products, Payment methods, Hourly sales\n' +
        '- **Products** – CRUD with variants, modifiers, inventory tracking\n' +
        '- **Categories** – Hierarchical product categories\n' +
        '- **Orders** – Create, List, Receipt, Void, Refund\n' +
        '- **Customers** – CRUD with loyalty points and order history\n' +
        '- **Employees** – CRUD with roles and PIN management\n' +
        '- **Inventory** – Stock levels, Low-stock alerts, Adjustments\n' +
        '- **Taxes** – Tax rate management per store\n' +
        '- **Shifts** – Open/Close cash register shifts\n' +
        '- **Stores** – Multi-store listing, switching, and settings\n' +
        '- **Export** – CSV export for orders and products\n' +
        '- **Activity Logs** – Audit trail for all actions\n',
      )
      .setVersion('2.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const port = config.get('PORT', 3007);
  await app.listen(port);
  logger.log(`🚀 KINSAEP API running on http://localhost:${port}/v1`, 'Bootstrap');
  logger.log(`📖 Swagger docs: http://localhost:${port}/docs`, 'Bootstrap');
}

bootstrap();
