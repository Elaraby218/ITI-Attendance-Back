import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

// Set timezone from .env (default: Africa/Cairo for Egypt)
const timezone = process.env.TIMEZONE || 'Africa/Cairo';
process.env.TZ = timezone;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable cookie parsing
  app.use(cookieParser());

  // Enable validation pipe
  app.useGlobalPipes(new ValidationPipe());

  // Enable CORS for frontend
  app.enableCors({
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3001',
      'http://localhost:5174',
    ],
    credentials: true, // Allow cookies to be sent with requests
  });

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('Attendance System API')
    .setDescription('Complete API documentation for the Attendance System')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'JWT',
    )
    .addTag('Auth', 'Authentication endpoints (register, login, logout)')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`✅ Application is running on: http://localhost:${port}`);
  console.log(`📚 Swagger documentation: http://localhost:${port}/api`);
  console.log(`🔐 HttpOnly Cookies: Enabled (JavaScript cannot access tokens)`);
  console.log(`🕐 Timezone: ${timezone} - ${new Date().toLocaleString('en-EG', { timeZone: timezone })}`);
}
bootstrap();
