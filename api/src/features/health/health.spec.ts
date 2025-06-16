import { 
  INestApplication, 
  ValidationPipe, 
  VersioningType,
} from '@nestjs/common';
import { Test, TestingModule } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "@/app.module";
import { HealthController } from "./health.controller";
import { validationSchema } from "@/core/config/validation.schema";

describe("HealthController", () => {
  let app: INestApplication;
  let controller: HealthController;
  let config: ReturnType<typeof validationSchema.parse>;
  let apiPrefix: string;
  let moduleFixture: TestingModule;

  beforeAll(async () => {
    try {
      moduleFixture = await Test.createTestingModule({
        imports: [AppModule],
        controllers: [HealthController],
      }).compile();

      app = moduleFixture.createNestApplication();

      // Configure app similar to main.ts
      config = validationSchema.parse(process.env);
      apiPrefix = config.API_PREFIX;
      
      // Apply global pipes
      app.useGlobalPipes(new ValidationPipe({ transform: true }));
      
      // Set global prefix
      app.setGlobalPrefix(apiPrefix);
      
      app.enableVersioning({
        type: VersioningType.URI,
        defaultVersion: config.API_VERSION,
      });

      await app.init();
      controller = moduleFixture.get<HealthController>(HealthController);
    } catch (error) {
      console.error('Error during test setup:', error);
      throw error;
    }
  }, 30000); // 30s timeout for beforeAll

  afterAll(async () => {
    try {
      if (app) {
        await app.close();
      }
    } catch (error) {
      console.error('Error during test teardown:', error);
    }
  });

  describe("Unit Tests", () => {
    it("should be defined", () => {
      expect(controller).toBeDefined();
    });

    it("should return OK for health check", () => {
      expect(controller.check()).toBe("OK");
    });
  });

  describe("Integration Tests", () => {
    describe("Health Check Endpoint", () => {
      // The health endpoint is versioned but not prefixed with apiPrefix in the controller
      const healthEndpoint = '/api/v1/health';

      it("should return OK with metadata", async () => {
        const response = await request(app.getHttpServer())
          .get(healthEndpoint)
          .expect(200);
          
        // Check the response has the expected structure with metadata
        expect(response.body).toEqual({
          success: true,
          data: 'OK',
          meta: {
            apiVersion: 'v1',
            method: 'GET',
            path: expect.stringContaining('/v1/health'),
            processingTime: expect.any(Number),
            requestId: expect.any(String),
            statusCode: 200,
            timestamp: expect.any(String)
          }
        });
      });

      it("should handle concurrent requests", async () => {
        const requests = Array(3)
          .fill(null)
          .map(() =>
            request(app.getHttpServer())
              .get(healthEndpoint)
              .expect(200)
              .expect((res) => {
                expect(res.body).toMatchObject({
                  success: true,
                  data: 'OK',
                  meta: {
                    statusCode: 200
                  }
                });
              })
          );

        await Promise.all(requests);
      });

      it("should return 404 for non-existent routes", () => {
        return request(app.getHttpServer())
          .get(`/api/v1/non-existent-route`)
          .expect(404);
      });
    });
  });
});
