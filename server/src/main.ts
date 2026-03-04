import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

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
        '- **Stores** – Multi-store listing and switching\n',
      )
      .setVersion('2.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const port = config.get('PORT', 3001);
  await app.listen(port);
  console.log(`🚀 KINSAEP API running on http://localhost:${port}/v1`);
  console.log(`📖 Swagger docs: http://localhost:${port}/docs`);
}

bootstrap();
