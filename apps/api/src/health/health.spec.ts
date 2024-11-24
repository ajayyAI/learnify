import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { setupMiddleware } from '../app.middleware';
import { validationSchema } from '../config/validation.schema';

describe('HealthController', () => {
  let app: INestApplication;
  let controller: HealthController;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    
    // Configure app similar to main.ts
    const config = validationSchema.parse(process.env);
    app.setGlobalPrefix(config.API_PREFIX);
    app.enableVersioning({
      type: VersioningType.URI,
    });
    
    await setupMiddleware(app);
    await app.init();

    controller = moduleFixture.get<HealthController>(HealthController);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Unit Tests', () => {
    it('should be defined', () => {
      expect(controller).toBeDefined();
    });

    it('should return health check data', () => {
      const result = controller.check();
      
      expect(result).toEqual(expect.objectContaining({
        status: 'ok',
        timestamp: expect.any(String),
        uptime: expect.any(Number),
        memory: expect.objectContaining({
          heapTotal: expect.any(Number),
          heapUsed: expect.any(Number),
          rss: expect.any(Number),
          external: expect.any(Number),
        }),
      }));
    });

    it('should return valid ISO timestamp', () => {
      const result = controller.check();
      const timestamp = new Date(result.timestamp);
      expect(timestamp).toBeInstanceOf(Date);
      expect(isNaN(timestamp.getTime())).toBe(false);
    });
  });

  describe('Integration Tests', () => {
    it('GET /api/v1/health should return 200', () => {
      return request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual({
            data: expect.objectContaining({
              status: 'ok',
              timestamp: expect.any(String),
              uptime: expect.any(Number),
              memory: expect.objectContaining({
                heapTotal: expect.any(Number),
                heapUsed: expect.any(Number),
                rss: expect.any(Number),
                external: expect.any(Number),
              }),
            }),
            meta: expect.objectContaining({
              timestamp: expect.any(String),
            }),
          });
        });
    });

    it('GET /api/v1/health should return correct content-type', () => {
      return request(app.getHttpServer())
        .get('/api/v1/health')
        .expect('Content-Type', /json/);
    });

    it('GET /api/v1/health should handle concurrent requests', async () => {
      const requests = Array(3).fill(null).map(() =>
        request(app.getHttpServer())
          .get('/api/v1/health')
          .expect(200)
          .expect('Content-Type', /json/)
      );

      await Promise.all(requests);
    });
  });
});
